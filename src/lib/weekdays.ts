import { t } from "@/i18n";

/** Monday-first weekday index: 0=Mon … 6=Sun. */

/** @deprecated Prefer weekdayShortLabel — kept for non-reactive call sites. */
export const WEEKDAY_LABELS_SHORT = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
] as const;

/** @deprecated Prefer weekdayLabel — kept for non-reactive call sites. */
export const WEEKDAY_LABELS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export function weekdayShortLabel(day: number): string {
  return t(`weekdays.short.${day}`);
}

export function weekdayLabel(day: number): string {
  return t(`weekdays.full.${day}`);
}

export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Today's weekday in Monday-first indexing (local timezone). */
export function todayWeekdayIndex(now = new Date()): WeekdayIndex {
  // JS getDay: 0=Sun … 6=Sat → Mon=0 … Sun=6
  return ((now.getDay() + 6) % 7) as WeekdayIndex;
}

export function startOfLocalDay(now = new Date()): number {
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
}

/** Local calendar date key `YYYY-MM-DD`. */
export function formatLocalDate(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Parse `YYYY-MM-DD` into a local Date at midnight (invalid → null). */
export function parseLocalDate(dateKey: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function addLocalDays(now: Date, days: number): Date {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

export function endOfLocalDay(now = new Date()): number {
  return startOfLocalDay(now) + 24 * 60 * 60 * 1000 - 1;
}

/** Parse stored JSON weekdays; invalid / empty → []. */
export function parseWeekdays(raw: string | null | undefined): WeekdayIndex[] {
  if (!raw) return [];
  try {
    const value = JSON.parse(raw) as unknown;
    if (!Array.isArray(value)) return [];
    const days = value
      .filter((n): n is number => typeof n === "number" && n >= 0 && n <= 6)
      .map((n) => n as WeekdayIndex);
    return [...new Set(days)].sort((a, b) => a - b);
  } catch {
    return [];
  }
}

export function serializeWeekdays(days: number[]): string | null {
  const normalized = [
    ...new Set(
      days.filter((n) => Number.isInteger(n) && n >= 0 && n <= 6),
    ),
  ].sort((a, b) => a - b);
  if (normalized.length === 0) return null;
  return JSON.stringify(normalized);
}

export function formatWeekdaysShort(days: number[]): string | null {
  const normalized = parseWeekdays(JSON.stringify(days));
  if (normalized.length === 0) return null;
  return normalized.map((d) => weekdayShortLabel(d)).join(", ");
}
