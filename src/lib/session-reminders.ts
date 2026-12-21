import { AppState, Platform } from "react-native";
import {
  AndroidImportance,
  IosAuthorizationStatus,
  SchedulableTriggerInputTypes,
  cancelScheduledNotificationAsync,
  getAllScheduledNotificationsAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
  type NotificationPermissionsStatus,
} from "expo-notifications";
import { getDb } from "@/db/client";
import { t } from "@/i18n";
import {
  getQuietHoursEnabled,
  getQuietHoursWindow,
  getReminderTime,
  getRemindersEnabled,
} from "@/lib/preferences";
import {
  addLocalDays,
  formatLocalDate,
  parseWeekdays,
  todayWeekdayIndex,
  type WeekdayIndex,
} from "@/lib/weekdays";

const ANDROID_CHANNEL_ID = "session-reminders";
const REMINDER_KIND = "session_reminder";
const ANALYSIS_KIND = "analysis_ready";
const MISSED_KIND = "missed_session";
const SESSION_TIMER_KIND = "session_timer";
const REMINDER_KINDS = new Set([REMINDER_KIND, ANALYSIS_KIND, MISSED_KIND]);
const HOME_URL = "/(app)/(tabs)/home";
const PROGRESS_URL = "/(app)/(tabs)/progress";

if (Platform.OS === "ios" || Platform.OS === "android") {
  setNotificationHandler({
    handleNotification: async (notification) => {
      const kind = notification.request.content.data?.kind;
      if (kind === SESSION_TIMER_KIND) {
        const foreground = AppState.currentState === "active";
        return {
          shouldShowBanner: !foreground,
          shouldShowList: !foreground,
          shouldPlaySound: !foreground,
          shouldSetBadge: false,
        };
      }
      return {
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
      };
    },
  });
}

/** App Mon=0…Sun=6 → Expo/iOS Sun=1…Sat=7. */
export function toExpoWeekday(appWeekday: WeekdayIndex): number {
  return appWeekday === 6 ? 1 : appWeekday + 2;
}

export async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== "android") return;
  await setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: t("settings.remindersChannel"),
    importance: AndroidImportance.DEFAULT,
  });
}

/** Request notification permission. Returns whether we may schedule. */
export async function requestReminderPermissions(): Promise<boolean> {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return false;
  await ensureAndroidChannel();
  const current = await getPermissionsAsync();
  if (isPermissionGranted(current)) return true;
  const requested = await requestPermissionsAsync();
  return isPermissionGranted(requested);
}

export async function hasReminderPermissions(): Promise<boolean> {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return false;
  const current = await getPermissionsAsync();
  return isPermissionGranted(current);
}

export async function areNotificationPermissionsDenied(): Promise<boolean> {
  if (Platform.OS !== "ios" && Platform.OS !== "android") return false;
  const current = await getPermissionsAsync();
  if (isPermissionGranted(current)) return false;
  if (Platform.OS === "ios") {
    return current.ios?.status === IosAuthorizationStatus.DENIED;
  }
  return current.status === "denied";
}

function isPermissionGranted(status: NotificationPermissionsStatus): boolean {
  if (status.granted) return true;
  if (Platform.OS === "ios") {
    const ios = status.ios?.status;
    return (
      ios === IosAuthorizationStatus.AUTHORIZED ||
      ios === IosAuthorizationStatus.PROVISIONAL
    );
  }
  return false;
}

/**
 * Cancel and rebuild local session reminders from SQLite + prefs.
 * Failures are swallowed — reminders must never break training flows.
 */
export async function resyncSessionReminders(): Promise<void> {
  try {
    if (Platform.OS !== "ios" && Platform.OS !== "android") return;

    await ensureAndroidChannel();
    const enabled = await getRemindersEnabled();
    const permitted = await hasReminderPermissions();

    await cancelReminderNotifications();

    if (!enabled || !permitted) return;

    const { hour, minute } = await getReminderTime();
    const quiet = await loadQuietHours();
    const fireHourMinute = shiftOutOfQuietHours(hour, minute, quiet);
    const weekdays = await listActiveWeeklyReminderWeekdays();
    const { resolveSessionsForDate } = await import("@/db/repositories");
    const now = new Date();
    const today = todayWeekdayIndex(now);
    const todayDue = await resolveSessionsForDate(formatLocalDate(now));
    const todayDone = todayDue.length === 0;

    const content = {
      title: t("settings.reminderNotificationTitle"),
      body: t("settings.reminderNotificationBody"),
      data: { kind: REMINDER_KIND, url: HOME_URL },
      ...(Platform.OS === "android" ? { channelId: ANDROID_CHANNEL_ID } : {}),
    };

    for (const day of weekdays) {
      if (day === today && todayDone) {
        const next = applyQuietHours(
          nextWeekAt(now, fireHourMinute.hour, fireHourMinute.minute),
          quiet,
        );
        await scheduleNotificationAsync({
          content,
          trigger: {
            type: SchedulableTriggerInputTypes.DATE,
            date: next,
            ...(Platform.OS === "android"
              ? { channelId: ANDROID_CHANNEL_ID }
              : {}),
          },
        });
        continue;
      }

      await scheduleNotificationAsync({
        content,
        trigger: {
          type: SchedulableTriggerInputTypes.WEEKLY,
          weekday: toExpoWeekday(day),
          hour: fireHourMinute.hour,
          minute: fireHourMinute.minute,
          ...(Platform.OS === "android"
            ? { channelId: ANDROID_CHANNEL_ID }
            : {}),
        },
      });
    }

    await scheduleUpcomingEntryReminders(fireHourMinute, quiet, content);
    await scheduleMissedSessionNudge(quiet);
    await maybeRescheduleAnalysisReady(quiet);
  } catch {
    // Offline / simulator / denied — keep training UX unaffected.
  }
}

type QuietHours = {
  enabled: boolean;
  startMinutes: number;
  endMinutes: number;
};

/** Cancels reminder kinds only so an in-session timer alert can stay scheduled. */
async function cancelReminderNotifications(): Promise<void> {
  const scheduled = await getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((notification) =>
        REMINDER_KINDS.has(String(notification.content.data?.kind ?? "")),
      )
      .map((notification) =>
        cancelScheduledNotificationAsync(notification.identifier),
      ),
  );
}

async function loadQuietHours(): Promise<QuietHours> {
  const enabled = await getQuietHoursEnabled();
  const window = await getQuietHoursWindow();
  return {
    enabled,
    startMinutes: window.startHour * 60 + window.startMinute,
    endMinutes: window.endHour * 60 + window.endMinute,
  };
}

function minutesOfDay(hour: number, minute: number): number {
  return hour * 60 + minute;
}

function isInQuietHours(minutes: number, quiet: QuietHours): boolean {
  if (!quiet.enabled) return false;
  if (quiet.startMinutes === quiet.endMinutes) return false;
  if (quiet.startMinutes < quiet.endMinutes) {
    return minutes >= quiet.startMinutes && minutes < quiet.endMinutes;
  }
  return minutes >= quiet.startMinutes || minutes < quiet.endMinutes;
}

function shiftOutOfQuietHours(
  hour: number,
  minute: number,
  quiet: QuietHours,
): { hour: number; minute: number } {
  const minutes = minutesOfDay(hour, minute);
  if (!isInQuietHours(minutes, quiet)) return { hour, minute };
  const end = quiet.endMinutes;
  return { hour: Math.floor(end / 60) % 24, minute: end % 60 };
}

function applyQuietHours(date: Date, quiet: QuietHours): Date {
  const next = new Date(date);
  const shifted = shiftOutOfQuietHours(
    next.getHours(),
    next.getMinutes(),
    quiet,
  );
  if (
    shifted.hour === next.getHours() &&
    shifted.minute === next.getMinutes()
  ) {
    return next;
  }
  // If we jumped earlier in the day because the window wraps, push to next day.
  const before = minutesOfDay(next.getHours(), next.getMinutes());
  const after = minutesOfDay(shifted.hour, shifted.minute);
  next.setHours(shifted.hour, shifted.minute, 0, 0);
  if (after < before && quiet.startMinutes > quiet.endMinutes) {
    next.setDate(next.getDate() + 1);
  }
  return next;
}

async function scheduleUpcomingEntryReminders(
  fire: { hour: number; minute: number },
  quiet: QuietHours,
  content: {
    title: string;
    body: string;
    data: Record<string, string>;
  },
) {
  const db = await getDb();
  const todayKey = formatLocalDate();
  const rows = await db.getAllAsync<{ planned_date: string }>(
    `SELECT DISTINCT planned_date FROM schedule_entries
     WHERE status = 'planned' AND planned_date >= ?
     ORDER BY planned_date ASC
     LIMIT 14`,
    todayKey,
  );
  for (const row of rows) {
    const [y, m, d] = row.planned_date.split("-").map(Number);
    if (!y || !m || !d) continue;
    const fireAt = applyQuietHours(
      new Date(y, m - 1, d, fire.hour, fire.minute, 0, 0),
      quiet,
    );
    if (fireAt.getTime() <= Date.now()) continue;
    await scheduleNotificationAsync({
      content,
      trigger: {
        type: SchedulableTriggerInputTypes.DATE,
        date: fireAt,
        ...(Platform.OS === "android"
          ? { channelId: ANDROID_CHANNEL_ID }
          : {}),
      },
    });
  }
}

async function scheduleMissedSessionNudge(quiet: QuietHours) {
  const { resolveSessionsForDate } = await import("@/db/repositories");
  const yesterday = addLocalDays(new Date(), -1);
  const due = await resolveSessionsForDate(formatLocalDate(yesterday));
  if (due.length === 0) return;

  const fireAt = applyQuietHours(
    new Date(
      new Date().getFullYear(),
      new Date().getMonth(),
      new Date().getDate(),
      10,
      0,
      0,
      0,
    ),
    quiet,
  );
  if (fireAt.getTime() <= Date.now()) return;

  await scheduleNotificationAsync({
    content: {
      title: t("settings.missedSessionTitle"),
      body: t("settings.missedSessionBody"),
      data: { kind: MISSED_KIND, url: HOME_URL },
      ...(Platform.OS === "android" ? { channelId: ANDROID_CHANNEL_ID } : {}),
    },
    trigger: {
      type: SchedulableTriggerInputTypes.DATE,
      date: fireAt,
      ...(Platform.OS === "android" ? { channelId: ANDROID_CHANNEL_ID } : {}),
    },
  });
}

async function maybeRescheduleAnalysisReady(quiet: QuietHours) {
  const db = await getDb();
  const pending = await db.getFirstAsync<{ c: number }>(
    "SELECT COUNT(*) as c FROM recommendations WHERE status = 'pending'",
  );
  if ((pending?.c ?? 0) === 0) return;
  const fireAt = applyQuietHours(
    new Date(Date.now() + 30 * 60 * 1000),
    quiet,
  );
  await scheduleNotificationAsync({
    content: {
      title: t("settings.analysisReadyTitle"),
      body: t("settings.analysisReadyBody"),
      data: { kind: ANALYSIS_KIND, url: PROGRESS_URL },
      ...(Platform.OS === "android" ? { channelId: ANDROID_CHANNEL_ID } : {}),
    },
    trigger: {
      type: SchedulableTriggerInputTypes.DATE,
      date: fireAt,
      ...(Platform.OS === "android" ? { channelId: ANDROID_CHANNEL_ID } : {}),
    },
  });
}

function nextWeekAt(now: Date, hour: number, minute: number): Date {
  const next = new Date(now);
  next.setDate(next.getDate() + 7);
  next.setHours(hour, minute, 0, 0);
  return next;
}

async function listActiveWeeklyReminderWeekdays(): Promise<WeekdayIndex[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ schedule_weekdays: string | null }>(
    `SELECT s.schedule_weekdays
     FROM session_templates s
     JOIN programs p ON p.id = s.program_id
     WHERE p.status = 'active'
       AND p.schedule_mode = 'weekly'
       AND s.schedule_weekdays IS NOT NULL
       AND EXISTS (
         SELECT 1 FROM workout_exercises we WHERE we.session_id = s.id
       )`,
  );

  const days = new Set<WeekdayIndex>();
  for (const row of rows) {
    for (const day of parseWeekdays(row.schedule_weekdays)) {
      days.add(day);
    }
  }
  return [...days].sort((a, b) => a - b);
}

/**
 * One-shot local notification when progression suggestions were created but
 * the athlete left without clearing them on the post-session prompt.
 */
export async function scheduleAnalysisReadyNotification(): Promise<void> {
  try {
    if (Platform.OS !== "ios" && Platform.OS !== "android") return;
    const enabled = await getRemindersEnabled();
    const permitted = await hasReminderPermissions();
    if (!enabled || !permitted) return;

    await ensureAndroidChannel();
    const quiet = await loadQuietHours();
    const fireAt = applyQuietHours(
      new Date(Date.now() + 30 * 60 * 1000),
      quiet,
    );
    await scheduleNotificationAsync({
      content: {
        title: t("settings.analysisReadyTitle"),
        body: t("settings.analysisReadyBody"),
        data: { kind: ANALYSIS_KIND, url: PROGRESS_URL },
        ...(Platform.OS === "android" ? { channelId: ANDROID_CHANNEL_ID } : {}),
      },
      trigger: {
        type: SchedulableTriggerInputTypes.DATE,
        date: fireAt,
        ...(Platform.OS === "android"
          ? { channelId: ANDROID_CHANNEL_ID }
          : {}),
      },
    });
  } catch {
    // Reminders must never break the finish flow.
  }
}
