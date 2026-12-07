import { Platform } from "react-native";
import {
  AndroidImportance,
  IosAuthorizationStatus,
  SchedulableTriggerInputTypes,
  cancelAllScheduledNotificationsAsync,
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
  getReminderTime,
  getRemindersEnabled,
} from "@/lib/preferences";
import {
  endOfLocalDay,
  parseWeekdays,
  startOfLocalDay,
  todayWeekdayIndex,
  type WeekdayIndex,
} from "@/lib/weekdays";

const ANDROID_CHANNEL_ID = "session-reminders";
const REMINDER_KIND = "session_reminder";
const HOME_URL = "/(app)/(tabs)/home";

if (Platform.OS === "ios" || Platform.OS === "android") {
  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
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

    await cancelAllScheduledNotificationsAsync();

    if (!enabled || !permitted) return;

    const { hour, minute } = await getReminderTime();
    const weekdays = await listActiveWeeklyReminderWeekdays();
    if (weekdays.length === 0) return;

    const now = new Date();
    const today = todayWeekdayIndex(now);
    const skipToday =
      weekdays.includes(today) &&
      isBeforeReminderTime(now, hour, minute) &&
      (await areAllTodaysWeeklySessionsDone(now));

    const content = {
      title: t("settings.reminderNotificationTitle"),
      body: t("settings.reminderNotificationBody"),
      data: { kind: REMINDER_KIND, url: HOME_URL },
      ...(Platform.OS === "android" ? { channelId: ANDROID_CHANNEL_ID } : {}),
    };

    for (const day of weekdays) {
      if (day === today && skipToday) {
        const next = nextWeekAt(now, hour, minute);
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
          hour,
          minute,
          ...(Platform.OS === "android"
            ? { channelId: ANDROID_CHANNEL_ID }
            : {}),
        },
      });
    }
  } catch {
    // Offline / simulator / denied — keep training UX unaffected.
  }
}

function isBeforeReminderTime(
  now: Date,
  hour: number,
  minute: number,
): boolean {
  const current = now.getHours() * 60 + now.getMinutes();
  return current < hour * 60 + minute;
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

async function areAllTodaysWeeklySessionsDone(now = new Date()): Promise<boolean> {
  const db = await getDb();
  const today = todayWeekdayIndex(now);
  const dayStart = startOfLocalDay(now);
  const dayEnd = endOfLocalDay(now);

  const candidates = await db.getAllAsync<{
    id: string;
    schedule_weekdays: string | null;
  }>(
    `SELECT s.id, s.schedule_weekdays
     FROM session_templates s
     JOIN programs p ON p.id = s.program_id
     WHERE p.status = 'active'
       AND p.schedule_mode = 'weekly'
       AND s.schedule_weekdays IS NOT NULL
       AND EXISTS (
         SELECT 1 FROM workout_exercises we WHERE we.session_id = s.id
       )`,
  );

  const dueIds: string[] = [];
  for (const session of candidates) {
    if (parseWeekdays(session.schedule_weekdays).includes(today)) {
      dueIds.push(session.id);
    }
  }
  if (dueIds.length === 0) return true;

  const completed = await db.getAllAsync<{ session_template_id: string }>(
    `SELECT DISTINCT session_template_id
     FROM workout_logs
     WHERE status = 'completed'
       AND session_template_id IS NOT NULL
       AND completed_at >= ? AND completed_at <= ?`,
    dayStart,
    dayEnd,
  );
  const doneIds = new Set(completed.map((row) => row.session_template_id));
  return dueIds.every((id) => doneIds.has(id));
}
