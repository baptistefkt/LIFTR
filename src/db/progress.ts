import { getDb } from "@/db/client";
import { getLocale } from "@/i18n";
import { getCachedAthleteProfile } from "@/domain/athlete-profile-store";
import { computeWeeklyStreak, isComeback } from "@/domain/gamification/streak";
import {
  classifySetPr,
  type PriorBests,
  type PrHit,
} from "@/domain/gamification/pr";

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

export type MetricTrendKind = "load" | "reps" | "duration";

export type MetricTrendPoint = {
  at: number;
  label: string;
  value: number;
};

export type WorkoutComparisonSet = {
  exerciseName: string;
  trackingMode: "reps" | "duration";
  setNumber: number;
  status: string;
  targetReps: number | null;
  actualReps: number | null;
  targetDurationSec: number | null;
  actualDurationSec: number | null;
  loadKg: number | null;
};

export type WorkoutComparison = {
  workoutLogId: string;
  sessionName: string | null;
  completedAt: number | null;
  sets: WorkoutComparisonSet[];
};

export type PersonalRecord = {
  exerciseId: string;
  exerciseName: string;
  loadKg: number;
  at: number;
};

export type ProgressSnapshot = {
  sessionsThisWeek: number;
  /** Consecutive weeks that hit the weekly session goal. */
  streakWeeks: number;
  weeklyGoal: number;
  freezeBanked: boolean;
  /** Training history exists but there has been a long gap. */
  comeback: boolean;
  pendingSuggestions: number;
};

const DEFAULT_WEEKLY_GOAL = 3;
const STREAK_LOOKBACK_WEEKS = 26;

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

  const lookbackStart = weekStart - STREAK_LOOKBACK_WEEKS * WEEK_MS;
  const recentLogs = await db.getAllAsync<{ started_at: number }>(
    `SELECT started_at FROM workout_logs
     WHERE status = 'completed' AND started_at >= ?`,
    lookbackStart,
  );
  const perWeek = new Map<number, number>();
  for (const row of recentLogs) {
    const key = startOfWeek(row.started_at);
    perWeek.set(key, (perWeek.get(key) ?? 0) + 1);
  }
  const pastWeeks: number[] = [];
  for (let i = STREAK_LOOKBACK_WEEKS; i >= 1; i--) {
    pastWeeks.push(perWeek.get(weekStart - i * WEEK_MS) ?? 0);
  }

  const profile = await getCachedAthleteProfile();
  const weeklyGoal = Math.max(
    1,
    profile?.sessionsPerWeek ?? DEFAULT_WEEKLY_GOAL,
  );
  const streak = computeWeeklyStreak({
    pastWeeks,
    currentWeek: sessionsThisWeek,
    goal: weeklyGoal,
  });

  const last = await db.getFirstAsync<{ started_at: number }>(
    `SELECT started_at FROM workout_logs
     WHERE status = 'completed'
     ORDER BY started_at DESC LIMIT 1`,
  );

  return {
    sessionsThisWeek,
    streakWeeks: streak.weeks,
    weeklyGoal,
    freezeBanked: streak.freezeBanked,
    comeback: isComeback(last?.started_at ?? null, Date.now()),
    pendingSuggestions,
  };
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
       AND COALESCE(s.section, 'main') != 'warmup'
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
    tracking_mode: "reps" | "duration";
  }>(
    `SELECT s.exercise_id,
            e.name as exercise_name,
            e.tracking_mode as tracking_mode,
            COUNT(*) as set_count
     FROM set_logs s
     JOIN exercises e ON e.id = s.exercise_id
     WHERE s.status = 'completed'
       AND COALESCE(s.section, 'main') != 'warmup'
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
  const points = await listExerciseMetricTrend(exerciseId, "load", limit);
  return points.map((point) => ({
    at: point.at,
    label: point.label,
    loadKg: point.value,
  }));
}

export async function listExerciseMetricTrend(
  exerciseId: string,
  metric: MetricTrendKind,
  limit = 12,
): Promise<MetricTrendPoint[]> {
  const db = await getDb();
  const formatter = new Intl.DateTimeFormat(getLocale(), {
    month: "short",
    day: "numeric",
  });

  if (metric === "load") {
    const rows = await db.getAllAsync<{
      started_at: number;
      value: number;
    }>(
      `SELECT l.started_at, MAX(s.load_kg) as value
       FROM set_logs s
       JOIN workout_logs l ON l.id = s.workout_log_id
       WHERE s.exercise_id = ?
         AND s.status = 'completed'
         AND COALESCE(s.section, 'main') != 'warmup'
         AND l.status = 'completed'
         AND s.load_kg IS NOT NULL
         AND s.load_kg > 0
       GROUP BY l.id
       ORDER BY l.started_at DESC
       LIMIT ?`,
      exerciseId,
      limit,
    );
    return rows.reverse().map((row) => ({
      at: row.started_at,
      label: formatter.format(row.started_at),
      value: row.value,
    }));
  }

  if (metric === "reps") {
    const rows = await db.getAllAsync<{
      started_at: number;
      value: number;
    }>(
      `SELECT l.started_at,
              AVG(COALESCE(s.actual_reps, s.target_reps, 0)) as value
       FROM set_logs s
       JOIN workout_logs l ON l.id = s.workout_log_id
       WHERE s.exercise_id = ?
         AND s.status = 'completed'
         AND COALESCE(s.section, 'main') != 'warmup'
         AND l.status = 'completed'
       GROUP BY l.id
       ORDER BY l.started_at DESC
       LIMIT ?`,
      exerciseId,
      limit,
    );
    return rows.reverse().map((row) => ({
      at: row.started_at,
      label: formatter.format(row.started_at),
      value: Math.round(row.value * 10) / 10,
    }));
  }

  const rows = await db.getAllAsync<{
    started_at: number;
    value: number;
  }>(
    `SELECT l.started_at,
            AVG(COALESCE(s.actual_duration_sec, s.target_duration_sec, 0)) as value
     FROM set_logs s
     JOIN workout_logs l ON l.id = s.workout_log_id
     WHERE s.exercise_id = ?
       AND s.status = 'completed'
       AND COALESCE(s.section, 'main') != 'warmup'
       AND l.status = 'completed'
     GROUP BY l.id
     ORDER BY l.started_at DESC
     LIMIT ?`,
    exerciseId,
    limit,
  );
  return rows.reverse().map((row) => ({
    at: row.started_at,
    label: formatter.format(row.started_at),
    value: Math.round(row.value),
  }));
}

export async function getWorkoutComparison(
  workoutLogId: string,
): Promise<WorkoutComparison | null> {
  const db = await getDb();
  const log = await db.getFirstAsync<{
    id: string;
    completed_at: number | null;
    session_name: string | null;
  }>(
    `SELECT l.id, l.completed_at, s.name as session_name
     FROM workout_logs l
     LEFT JOIN session_templates s ON s.id = l.session_template_id
     WHERE l.id = ?`,
    workoutLogId,
  );
  if (!log) return null;

  const rows = await db.getAllAsync<{
    exercise_name: string;
    tracking_mode: "reps" | "duration";
    set_number: number;
    status: string;
    target_reps: number | null;
    actual_reps: number | null;
    target_duration_sec: number | null;
    actual_duration_sec: number | null;
    load_kg: number | null;
  }>(
    `SELECT e.name as exercise_name,
            COALESCE(we.tracking_mode, e.tracking_mode) as tracking_mode,
            s.set_number,
            s.status,
            s.target_reps,
            s.actual_reps,
            s.target_duration_sec,
            s.actual_duration_sec,
            s.load_kg
     FROM set_logs s
     JOIN exercises e ON e.id = s.exercise_id
     LEFT JOIN workout_exercises we ON we.id = s.workout_exercise_id
     WHERE s.workout_log_id = ?
     ORDER BY CASE COALESCE(s.section, we.section, 'main') WHEN 'warmup' THEN 0 ELSE 1 END,
              COALESCE(we.sort_order, 0) ASC, s.updated_at ASC, s.set_number ASC`,
    workoutLogId,
  );

  return {
    workoutLogId: log.id,
    sessionName: log.session_name,
    completedAt: log.completed_at,
    sets: rows.map((row) => ({
      exerciseName: row.exercise_name,
      trackingMode: row.tracking_mode ?? "reps",
      setNumber: row.set_number,
      status: row.status,
      targetReps: row.target_reps,
      actualReps: row.actual_reps,
      targetDurationSec: row.target_duration_sec,
      actualDurationSec: row.actual_duration_sec,
      loadKg: row.load_kg,
    })),
  };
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
       AND COALESCE(s.section, 'main') != 'warmup'
       AND s.load_kg IS NOT NULL
       AND s.load_kg > 0
       AND s.load_kg = (
         SELECT MAX(s2.load_kg)
         FROM set_logs s2
         WHERE s2.exercise_id = s.exercise_id
           AND s2.status = 'completed'
           AND COALESCE(s2.section, 'main') != 'warmup'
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

export type RecapPr = PrHit & {
  exerciseId: string;
  exerciseName: string;
};

export type SessionRecap = {
  volumeKg: number;
  /** Percent change vs the previous completed run of the same session. */
  volumeDeltaPct: number | null;
  prs: RecapPr[];
};

type RecapSetRow = {
  exercise_id: string;
  exercise_name: string;
  tracking_mode: "reps" | "duration";
  load_kg: number | null;
  actual_reps: number | null;
  target_reps: number | null;
  actual_duration_sec: number | null;
};

function setVolume(row: {
  load_kg: number | null;
  actual_reps: number | null;
  target_reps: number | null;
}) {
  if (!row.load_kg || row.load_kg <= 0) return 0;
  return row.load_kg * (row.actual_reps ?? row.target_reps ?? 0);
}

/** Totals and personal records for a (possibly still in-progress) workout. */
export async function getSessionRecap(
  workoutLogId: string,
): Promise<SessionRecap> {
  const db = await getDb();
  const log = await db.getFirstAsync<{
    started_at: number;
    session_template_id: string | null;
  }>(
    "SELECT started_at, session_template_id FROM workout_logs WHERE id = ?",
    workoutLogId,
  );
  if (!log) return { volumeKg: 0, volumeDeltaPct: null, prs: [] };

  const rows = await db.getAllAsync<RecapSetRow>(
    `SELECT s.exercise_id,
            e.name as exercise_name,
            COALESCE(we.tracking_mode, e.tracking_mode) as tracking_mode,
            s.load_kg, s.actual_reps, s.target_reps, s.actual_duration_sec
     FROM set_logs s
     JOIN exercises e ON e.id = s.exercise_id
     LEFT JOIN workout_exercises we ON we.id = s.workout_exercise_id
     WHERE s.workout_log_id = ? AND s.status = 'completed'
       AND COALESCE(s.section, 'main') != 'warmup'`,
    workoutLogId,
  );

  const volumeKg = rows.reduce((sum, row) => sum + setVolume(row), 0);

  let volumeDeltaPct: number | null = null;
  if (log.session_template_id) {
    const previous = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM workout_logs
       WHERE status = 'completed'
         AND session_template_id = ?
         AND started_at < ?
         AND id != ?
       ORDER BY started_at DESC LIMIT 1`,
      log.session_template_id,
      log.started_at,
      workoutLogId,
    );
    if (previous) {
      const prevRows = await db.getAllAsync<{
        load_kg: number | null;
        actual_reps: number | null;
        target_reps: number | null;
      }>(
        `SELECT load_kg, actual_reps, target_reps FROM set_logs
         WHERE workout_log_id = ? AND status = 'completed'
           AND COALESCE(section, 'main') != 'warmup'`,
        previous.id,
      );
      const prevVolume = prevRows.reduce((sum, row) => sum + setVolume(row), 0);
      if (prevVolume > 0) {
        volumeDeltaPct = ((volumeKg - prevVolume) / prevVolume) * 100;
      }
    }
  }

  const byExercise = new Map<string, RecapSetRow[]>();
  for (const row of rows) {
    const list = byExercise.get(row.exercise_id) ?? [];
    list.push(row);
    byExercise.set(row.exercise_id, list);
  }

  const prs: RecapPr[] = [];
  for (const [exerciseId, sets] of byExercise) {
    const prior = await db.getFirstAsync<{
      max_load: number | null;
      max_reps: number | null;
      max_duration: number | null;
    }>(
      `SELECT MAX(CASE WHEN s.load_kg > 0 THEN s.load_kg END) as max_load,
              MAX(s.actual_reps) as max_reps,
              MAX(s.actual_duration_sec) as max_duration
       FROM set_logs s
       JOIN workout_logs l ON l.id = s.workout_log_id
       WHERE s.exercise_id = ?
         AND s.status = 'completed'
         AND COALESCE(s.section, 'main') != 'warmup'
         AND l.status = 'completed'
         AND l.id != ?
         AND l.started_at < ?`,
      exerciseId,
      workoutLogId,
      log.started_at,
    );
    const best = {
      load: Math.max(0, ...sets.map((s) => s.load_kg ?? 0)),
      reps: Math.max(0, ...sets.map((s) => s.actual_reps ?? 0)),
      duration: Math.max(0, ...sets.map((s) => s.actual_duration_sec ?? 0)),
    };
    const hit = classifySetPr(
      {
        trackingMode: sets[0].tracking_mode ?? "reps",
        loadKg: best.load || null,
        reps: best.reps || null,
        durationSec: best.duration || null,
      },
      {
        maxLoadKg: prior?.max_load ?? null,
        maxReps: prior?.max_reps ?? null,
        maxDurationSec: prior?.max_duration ?? null,
      },
    );
    if (hit) {
      prs.push({
        ...hit,
        exerciseId,
        exerciseName: sets[0].exercise_name,
      });
    }
  }

  return { volumeKg: Math.round(volumeKg), volumeDeltaPct, prs };
}

/** Best completed result per metric logged so far for an exercise. */
export async function getExercisePriorBests(
  exerciseId: string,
): Promise<PriorBests> {
  const db = await getDb();
  const row = await db.getFirstAsync<{
    max_load: number | null;
    max_reps: number | null;
    max_duration: number | null;
  }>(
    `SELECT MAX(CASE WHEN load_kg > 0 THEN load_kg END) as max_load,
            MAX(actual_reps) as max_reps,
            MAX(actual_duration_sec) as max_duration
     FROM set_logs
     WHERE exercise_id = ? AND status = 'completed'
       AND COALESCE(section, 'main') != 'warmup'`,
    exerciseId,
  );
  return {
    maxLoadKg: row?.max_load ?? null,
    maxReps: row?.max_reps ?? null,
    maxDurationSec: row?.max_duration ?? null,
  };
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
