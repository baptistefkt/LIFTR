import { Platform } from "react-native";
import {
  AndroidImportance,
  AndroidNotificationPriority,
  IosAuthorizationStatus,
  SchedulableTriggerInputTypes,
  cancelScheduledNotificationAsync,
  dismissNotificationAsync,
  getExactAlarmPermissionsAsync,
  getPermissionsAsync,
  requestExactAlarmPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
} from "expo-notifications";
import type { ActiveSetState } from "@/domain/session/runtime";
import { exerciseDisplayName } from "@/i18n/display";
import { t } from "@/i18n";
import {
  getTimerExactAlarmPrompted,
  getTimerNotificationsEnabled,
  setTimerExactAlarmPrompted,
} from "@/lib/preferences";
import {
  hasReminderPermissions,
  requestReminderPermissions,
} from "@/lib/session-reminders";

export const SESSION_TIMER_KIND = "session_timer";
export const SESSION_TIMER_ID = "session-timer";
const ANDROID_CHANNEL_ID = "session-timers";
const SESSION_URL = "/(app)/session";

type TimerAlert = {
  endsAt: number;
  title: string;
  body: string;
};

export async function ensureTimerAndroidChannel(): Promise<void> {
  if (Platform.OS !== "android") return;
  await setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: t("settings.timerAlertsChannel"),
    importance: AndroidImportance.HIGH,
    sound: "default",
    enableVibrate: true,
  });
}

/** Request notification permission, plus exact alarms on Android. */
export async function requestTimerNotificationPermissions(): Promise<boolean> {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return false;
  await ensureTimerAndroidChannel();
  const granted = await requestReminderPermissions();
  if (granted && Platform.OS === "android") {
    await requestExactAlarmsIfNeeded();
  }
  return granted;
}

/**
 * Ask once on session start when timer alerts are on and the OS prompt
 * has not been shown yet. Denied permission leaves in-app timers intact.
 */
export async function prepareSessionTimerNotifications(): Promise<void> {
  try {
    if (Platform.OS !== "ios" && Platform.OS !== "android") return;
    if (!(await getTimerNotificationsEnabled())) return;
    await ensureTimerAndroidChannel();
    const current = await getPermissionsAsync();
    if (isUndetermined(current)) {
      const granted = await requestReminderPermissions();
      if (!granted) return;
    } else if (!(await hasReminderPermissions())) {
      return;
    }
    if (Platform.OS === "android") {
      await requestExactAlarmsOnce();
    }
  } catch {
    // Timer alerts must never break the session.
  }
}

let syncChain: Promise<void> = Promise.resolve();

export function cancelSessionTimerNotification(): Promise<void> {
  const run = syncChain.then(
    () => cancelSessionTimerNotificationNow(),
    () => cancelSessionTimerNotificationNow(),
  );
  syncChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function cancelSessionTimerNotificationNow(): Promise<void> {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return;
  try {
    await cancelScheduledNotificationAsync(SESSION_TIMER_ID);
    await dismissNotificationAsync(SESSION_TIMER_ID);
  } catch {
    // Ignore missing native notification support.
  }
}

export async function dismissDeliveredSessionTimerNotification(): Promise<void> {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return;
  try {
    await dismissNotificationAsync(SESSION_TIMER_ID);
  } catch {
    // Ignore if nothing is in the tray.
  }
}

/** Schedule or cancel the end-of-timer alert from the current session snapshot. */
export function syncSessionTimerNotification(
  state: ActiveSetState | null,
): Promise<void> {
  const run = syncChain.then(
    () => syncSessionTimerNotificationNow(state),
    () => syncSessionTimerNotificationNow(state),
  );
  syncChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function syncSessionTimerNotificationNow(
  state: ActiveSetState | null,
): Promise<void> {
  try {
    if (Platform.OS !== "ios" && Platform.OS !== "android") return;
    if (
      !state ||
      !(await getTimerNotificationsEnabled()) ||
      !(await hasReminderPermissions())
    ) {
      await cancelSessionTimerNotificationNow();
      return;
    }

    const alert = timerAlertFromState(state);
    if (!alert || alert.endsAt <= Date.now() + 250) {
      await cancelSessionTimerNotificationNow();
      if (alert && alert.endsAt <= Date.now()) {
        await dismissDeliveredSessionTimerNotification();
      }
      return;
    }

    await ensureTimerAndroidChannel();
    await cancelScheduledNotificationAsync(SESSION_TIMER_ID);

    const exact =
      Platform.OS !== "android" || (await hasExactAlarmPermission());

    await scheduleNotificationAsync({
      identifier: SESSION_TIMER_ID,
      content: {
        title: alert.title,
        body: alert.body,
        sound: "default",
        data: { kind: SESSION_TIMER_KIND, url: SESSION_URL },
        ...(Platform.OS === "ios"
          ? { interruptionLevel: "timeSensitive" as const }
          : {
              channelId: ANDROID_CHANNEL_ID,
              priority: AndroidNotificationPriority.HIGH,
            }),
      },
      trigger: {
        type: SchedulableTriggerInputTypes.DATE,
        date: alert.endsAt,
        ...(Platform.OS === "android"
          ? {
              channelId: ANDROID_CHANNEL_ID,
              delivery: exact ? ("alarmClock" as const) : ("bestEffort" as const),
            }
          : {}),
      },
    });
  } catch {
    // Timer alerts must never break training flows.
  }
}

function timerAlertFromState(state: ActiveSetState): TimerAlert | null {
  if (state.pausedAt != null) return null;

  const current = state.exercises[state.exerciseIndex];
  const name = current?.exercise_name
    ? exerciseDisplayName(current.exercise_name)
    : null;

  if (
    (state.phase === "rest" || state.phase === "get_ready") &&
    state.restEndsAt != null
  ) {
    if (state.phase === "get_ready") {
      return {
        endsAt: state.restEndsAt,
        title: t("settings.timerGetReadyTitle"),
        body: t("settings.timerGetReadyBody"),
      };
    }
    return {
      endsAt: state.restEndsAt,
      title: t("settings.timerRestTitle"),
      body: name
        ? t("settings.timerRestBodyNamed", { name })
        : t("settings.timerRestBody"),
    };
  }

  if (
    state.phase === "work" &&
    current?.tracking_mode === "duration" &&
    state.workStartedAt != null
  ) {
    const targetSec = current.target_duration_sec ?? 0;
    if (targetSec <= 0) return null;
    return {
      endsAt: state.workStartedAt + targetSec * 1000,
      title: t("settings.timerDurationTitle"),
      body: name
        ? t("settings.timerDurationBodyNamed", { name })
        : t("settings.timerDurationBody"),
    };
  }

  return null;
}

async function requestExactAlarmsIfNeeded(): Promise<void> {
  if (Platform.OS !== "android") return;
  const current = await getExactAlarmPermissionsAsync();
  if (current.granted) return;
  await requestExactAlarmPermissionsAsync();
  await setTimerExactAlarmPrompted(true);
}

async function requestExactAlarmsOnce(): Promise<void> {
  if (Platform.OS !== "android") return;
  if (await hasExactAlarmPermission()) return;
  if (await getTimerExactAlarmPrompted()) return;
  await requestExactAlarmsIfNeeded();
}

async function hasExactAlarmPermission(): Promise<boolean> {
  if (Platform.OS !== "android") return true;
  const current = await getExactAlarmPermissionsAsync();
  return current.granted;
}

function isUndetermined(status: {
  granted: boolean;
  ios?: { status?: IosAuthorizationStatus };
  status?: string;
}): boolean {
  if (status.granted) return false;
  if (Platform.OS === "ios") {
    return status.ios?.status === IosAuthorizationStatus.NOT_DETERMINED;
  }
  return status.status === "undetermined";
}
