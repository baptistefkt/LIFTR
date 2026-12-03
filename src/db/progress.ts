import { getDb } from "@/db/client";
import { getLocale } from "@/i18n";

const DAY_MS = 86_400_000;
const WEEK_MS = 7 * DAY_MS;

function startOfLocalDay(timestamp: number) {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function startOfWeek(timestamp: number) {
  const date = new Date(startOfLocalDay(timestamp));
  const day = date.getDay(); // 0 Sun
  const mondayOffset = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + mondayOffset);
  return date.getTime();
}

export type WeeklyVolumePoint = {
  weekStart: number;
  label: string;
  volume: number;
};

export type LoadTrendPoint = {
  at: number;
  label: string;
  loadKg: number;
};

export type PersonalRecord = {
  exerciseId: string;
  exerciseName: string;
  loadKg: number;
  at: number;
};

export type ProgressSnapshot = {
  sessionsThisWeek: number;
  streakDays: number;
  pendingSuggestions: number;
};

export type WeekDayActivity = {
  dayStart: number;
  label: string;
  trained: boolean;
  isToday: boolean;
};

export async function getProgressSnapshot(): Promise<ProgressSnapshot> {
  const db = await getDb();
  const weekStart = startOfWeek(Date.now());
  const sessionsThisWeek =
    (
      await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) as count FROM workout_logs
         WHERE status = 'completed' AND started_at >= ?`,
        weekStart,
      )
    )?.count ?? 0;

  const pendingSuggestions =
    (
      await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) as count FROM recommendations WHERE status = 'pending'`,
      )
    )?.count ?? 0;

  const completedLogs = await db.getAllAsync<{ started_at: number }>(
    `SELECT started_at FROM workout_logs
     WHERE status = 'completed'
     ORDER BY started_at DESC
     LIMIT 120`,
  );

  const trained = new Set(
    completedLogs.map((row) => startOfLocalDay(row.started_at)),
  );
  let streakDays = 0;
  let cursor = startOfLocalDay(Date.now());
  // If nothing today, start counting from yesterday so an open day doesn't break streak.
  if (!trained.has(cursor)) {
    cursor -= DAY_MS;
  }
  while (trained.has(cursor)) {
    streakDays += 1;
    cursor -= DAY_MS;
  }

  return { sessionsThisWeek, streakDays, pendingSuggestions };
}

export async function listWeeklyVolume(
  weeks = 8,
): Promise<WeeklyVolumePoint[]> {
  const db = await getDb();
  const rangeStart = startOfWeek(Date.now()) - (weeks - 1) * WEEK_MS;
  const rows = await db.getAllAsync<{
    started_at: number;
    load_kg: number | null;
    actual_reps: number | null;
    target_reps: number | null;
  }>(
    `SELECT l.started_at, s.load_kg, s.actual_reps, s.target_reps
     FROM set_logs s
     JOIN workout_logs l ON l.id = s.workout_log_id
     WHERE s.status = 'completed'
       AND l.status = 'completed'
       AND l.started_at >= ?
       AND s.load_kg IS NOT NULL
       AND s.load_kg > 0`,
    rangeStart,
  );

  const buckets = new Map<number, number>();
  for (let i = 0; i < weeks; i++) {
    buckets.set(rangeStart + i * WEEK_MS, 0);
  }

  for (const row of rows) {
    const week = startOfWeek(row.started_at);
    if (!buckets.has(week)) continue;
    const reps = row.actual_reps ?? row.target_reps ?? 0;
    const volume = (row.load_kg ?? 0) * reps;
    buckets.set(week, (buckets.get(week) ?? 0) + volume);
  }

  const formatter = new Intl.DateTimeFormat(getLocale(), {
    month: "short",
    day: "numeric",
  });

  return [...buckets.entries()].map(([weekStart, volume]) => ({
    weekStart,
    label: formatter.format(weekStart),
    volume: Math.round(volume),
  }));
}

export async function listTopExercisesForTrends(limit = 8) {
  const db = await getDb();
  return db.getAllAsync<{
    exercise_id: string;
    exercise_name: string;
    set_count: number;
  }>(
    `SELECT s.exercise_id, e.name as exercise_name, COUNT(*) as set_count
     FROM set_logs s
     JOIN exercises e ON e.id = s.exercise_id
     WHERE s.status = 'completed' AND s.load_kg IS NOT NULL AND s.load_kg > 0
     GROUP BY s.exercise_id
     ORDER BY set_count DESC
     LIMIT ?`,
    limit,
  );
}

export async function listExerciseLoadTrend(
  exerciseId: string,
  limit = 12,
): Promise<LoadTrendPoint[]> {
  const db = await getDb();
  // Newest sessions first, then reverse so charts read left→right chronologically.
  const rows = await db.getAllAsync<{
    started_at: number;
    load_kg: number;
  }>(
    `SELECT l.started_at, MAX(s.load_kg) as load_kg
     FROM set_logs s
     JOIN workout_logs l ON l.id = s.workout_log_id
     WHERE s.exercise_id = ?
       AND s.status = 'completed'
       AND l.status = 'completed'
       AND s.load_kg IS NOT NULL
       AND s.load_kg > 0
     GROUP BY l.id
     ORDER BY l.started_at DESC
     LIMIT ?`,
    exerciseId,
    limit,
  );

  const formatter = new Intl.DateTimeFormat(getLocale(), {
    month: "short",
    day: "numeric",
  });

  return rows.reverse().map((row) => ({
    at: row.started_at,
    label: formatter.format(row.started_at),
    loadKg: row.load_kg,
  }));
}

export async function listPersonalRecords(
  limit = 8,
): Promise<PersonalRecord[]> {
  const db = await getDb();
  // Correlate the PR date with the set that actually hit MAX(load_kg).
  const rows = await db.getAllAsync<{
    exercise_id: string;
    exercise_name: string;
    load_kg: number;
    at: number;
  }>(
    `SELECT s.exercise_id,
            e.name as exercise_name,
            MAX(s.load_kg) as load_kg,
            MIN(l.started_at) as at
     FROM set_logs s
     JOIN exercises e ON e.id = s.exercise_id
     JOIN workout_logs l ON l.id = s.workout_log_id
     WHERE s.status = 'completed'
       AND s.load_kg IS NOT NULL
       AND s.load_kg > 0
       AND s.load_kg = (
         SELECT MAX(s2.load_kg)
         FROM set_logs s2
         WHERE s2.exercise_id = s.exercise_id
           AND s2.status = 'completed'
           AND s2.load_kg IS NOT NULL
           AND s2.load_kg > 0
       )
     GROUP BY s.exercise_id
     ORDER BY load_kg DESC
     LIMIT ?`,
    limit,
  );

  return rows.map((row) => ({
    exerciseId: row.exercise_id,
    exerciseName: row.exercise_name,
    loadKg: row.load_kg,
    at: row.at,
  }));
}

export async function listWeekActivity(): Promise<WeekDayActivity[]> {
  const db = await getDb();
  const today = startOfLocalDay(Date.now());
  const rangeStart = today - 6 * DAY_MS;
  const rows = await db.getAllAsync<{ started_at: number }>(
    `SELECT started_at FROM workout_logs
     WHERE status = 'completed' AND started_at >= ?`,
    rangeStart,
  );
  const trained = new Set(rows.map((row) => startOfLocalDay(row.started_at)));
  const formatter = new Intl.DateTimeFormat(getLocale(), {
    weekday: "narrow",
  });

  return Array.from({ length: 7 }, (_, index) => {
    const dayStart = rangeStart + index * DAY_MS;
    return {
      dayStart,
      label: formatter.format(dayStart),
      trained: trained.has(dayStart),
      isToday: dayStart === today,
    };
  });
}
