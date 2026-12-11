import { getDb } from "@/db/client";

const TIMER_SOUND_KEY = "timer_sound_enabled";
const HAPTICS_KEY = "haptics_enabled";
const REMINDERS_ENABLED_KEY = "reminders_enabled";
const REMINDER_HOUR_KEY = "reminder_hour";
const REMINDER_MINUTE_KEY = "reminder_minute";
const QUIET_HOURS_ENABLED_KEY = "quiet_hours_enabled";
const QUIET_HOURS_START_HOUR_KEY = "quiet_hours_start_hour";
const QUIET_HOURS_START_MINUTE_KEY = "quiet_hours_start_minute";
const QUIET_HOURS_END_HOUR_KEY = "quiet_hours_end_hour";
const QUIET_HOURS_END_MINUTE_KEY = "quiet_hours_end_minute";
const APPEARANCE_KEY = "appearance_preference";

export type AppearancePreference = "system" | "light" | "dark";
const APPEARANCE_VALUES = new Set<AppearancePreference>([
  "system",
  "light",
  "dark",
]);

export const DEFAULT_REMINDER_HOUR = 9;
export const DEFAULT_REMINDER_MINUTE = 0;
export const DEFAULT_QUIET_START_HOUR = 22;
export const DEFAULT_QUIET_START_MINUTE = 0;
export const DEFAULT_QUIET_END_HOUR = 7;
export const DEFAULT_QUIET_END_MINUTE = 0;

async function getBoolMeta(key: string, defaultValue = true): Promise<boolean> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM meta WHERE key = ?",
    key,
  );
  if (!row) return defaultValue;
  return row.value !== "0";
}

async function setBoolMeta(key: string, enabled: boolean): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    "INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)",
    key,
    enabled ? "1" : "0",
  );
}

async function getIntMeta(key: string, defaultValue: number): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM meta WHERE key = ?",
    key,
  );
  if (!row) return defaultValue;
  const parsed = Number.parseInt(row.value, 10);
  return Number.isFinite(parsed) ? parsed : defaultValue;
}

async function setIntMeta(key: string, value: number): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    "INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)",
    key,
    String(value),
  );
}

/** Device-local preference; default on when unset. */
export async function getTimerSoundEnabled(): Promise<boolean> {
  return getBoolMeta(TIMER_SOUND_KEY);
}

export async function setTimerSoundEnabled(enabled: boolean): Promise<void> {
  await setBoolMeta(TIMER_SOUND_KEY, enabled);
}

/** Device-local preference; default on when unset. */
export async function getHapticsEnabled(): Promise<boolean> {
  return getBoolMeta(HAPTICS_KEY);
}

export async function setHapticsEnabled(enabled: boolean): Promise<void> {
  await setBoolMeta(HAPTICS_KEY, enabled);
}

/** Device-local preference; default off when unset. */
export async function getRemindersEnabled(): Promise<boolean> {
  return getBoolMeta(REMINDERS_ENABLED_KEY, false);
}

export async function setRemindersEnabled(enabled: boolean): Promise<void> {
  await setBoolMeta(REMINDERS_ENABLED_KEY, enabled);
}

/** Local reminder clock time; defaults to 09:00. */
export async function getReminderTime(): Promise<{
  hour: number;
  minute: number;
}> {
  const [hour, minute] = await Promise.all([
    getIntMeta(REMINDER_HOUR_KEY, DEFAULT_REMINDER_HOUR),
    getIntMeta(REMINDER_MINUTE_KEY, DEFAULT_REMINDER_MINUTE),
  ]);
  return {
    hour: clamp(hour, 0, 23),
    minute: clamp(minute, 0, 59),
  };
}

export async function setReminderTime(
  hour: number,
  minute: number,
): Promise<void> {
  await setIntMeta(REMINDER_HOUR_KEY, clamp(hour, 0, 23));
  await setIntMeta(REMINDER_MINUTE_KEY, clamp(minute, 0, 59));
}

/** Quiet hours; default off. Window may wrap past midnight. */
export async function getQuietHoursEnabled(): Promise<boolean> {
  return getBoolMeta(QUIET_HOURS_ENABLED_KEY, false);
}

export async function setQuietHoursEnabled(enabled: boolean): Promise<void> {
  await setBoolMeta(QUIET_HOURS_ENABLED_KEY, enabled);
}

export async function getQuietHoursWindow(): Promise<{
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
}> {
  const [startHour, startMinute, endHour, endMinute] = await Promise.all([
    getIntMeta(QUIET_HOURS_START_HOUR_KEY, DEFAULT_QUIET_START_HOUR),
    getIntMeta(QUIET_HOURS_START_MINUTE_KEY, DEFAULT_QUIET_START_MINUTE),
    getIntMeta(QUIET_HOURS_END_HOUR_KEY, DEFAULT_QUIET_END_HOUR),
    getIntMeta(QUIET_HOURS_END_MINUTE_KEY, DEFAULT_QUIET_END_MINUTE),
  ]);
  return {
    startHour: clamp(startHour, 0, 23),
    startMinute: clamp(startMinute, 0, 59),
    endHour: clamp(endHour, 0, 23),
    endMinute: clamp(endMinute, 0, 59),
  };
}

export async function setQuietHoursWindow(input: {
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
}): Promise<void> {
  await setIntMeta(QUIET_HOURS_START_HOUR_KEY, clamp(input.startHour, 0, 23));
  await setIntMeta(
    QUIET_HOURS_START_MINUTE_KEY,
    clamp(input.startMinute, 0, 59),
  );
  await setIntMeta(QUIET_HOURS_END_HOUR_KEY, clamp(input.endHour, 0, 23));
  await setIntMeta(QUIET_HOURS_END_MINUTE_KEY, clamp(input.endMinute, 0, 59));
}

/** Device-local appearance; default follows system when unset. */
export async function getAppearancePreference(): Promise<AppearancePreference> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM meta WHERE key = ?",
    APPEARANCE_KEY,
  );
  if (!row || !APPEARANCE_VALUES.has(row.value as AppearancePreference)) {
    return "system";
  }
  return row.value as AppearancePreference;
}

export async function setAppearancePreference(
  preference: AppearancePreference,
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    "INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)",
    APPEARANCE_KEY,
    preference,
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}
