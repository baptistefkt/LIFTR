import { getDb } from "@/db/client";
import { createId } from "@/lib/id";
import { LIBRARY_EXERCISES } from "@/data/library";
import { enqueueSync } from "@/domain/sync/queue";

export type Program = {
  id: string;
  name: string;
  status: "active" | "archived";
  description?: string | null;
  sort_order: number;
};

export type SessionTemplate = {
  id: string;
  program_id: string;
  name: string;
  sort_order: number;
  schedule_day?: number | null;
};

export type Exercise = {
  id: string;
  name: string;
  tracking_mode: "reps" | "duration";
  origin: "library" | "custom";
  muscle_groups?: string | null;
  equipment?: string | null;
};

export type WorkoutExercise = {
  id: string;
  session_id: string;
  exercise_id: string;
  sort_order: number;
  tracking_mode: "reps" | "duration";
  sets: number;
  target_reps?: number | null;
  target_duration_sec?: number | null;
  load_kg?: number | null;
  rest_sec: number;
  exercise_name?: string;
};

export type Recommendation = {
  id: string;
  exercise_id: string;
  workout_exercise_id?: string | null;
  field: "loadKg" | "targetReps" | "targetDurationSec" | "sets";
  current_value: number;
  proposed_value: number;
  reason: string;
  status: "pending" | "accepted" | "rejected" | "edited";
  rule_version: string;
  updated_at: number;
  exercise_name?: string | null;
};

export async function seedLibraryExercises() {
  const db = await getDb();
  const existing = await db.getAllAsync<{ name: string }>(
    "SELECT name FROM exercises WHERE origin = 'library'",
  );
  const have = new Set(existing.map((row) => row.name.toLowerCase()));
  const missing = LIBRARY_EXERCISES.filter(
    (item) => !have.has(item.name.toLowerCase()),
  );
  if (missing.length === 0) return;

  const now = Date.now();
  await db.withTransactionAsync(async () => {
    for (const item of missing) {
      const id = createId("ex");
      await db.runAsync(
        `INSERT INTO exercises
          (id, name, description, muscle_groups, equipment, origin, tracking_mode, updated_at, dirty)
         VALUES (?, ?, NULL, ?, ?, 'library', ?, ?, 1)`,
        id,
        item.name,
        JSON.stringify(item.muscleGroups),
        item.equipment,
        item.trackingMode,
        now,
      );
      await enqueueSync({
        entityType: "exercise",
        entityLocalId: id,
        operation: "upsert",
        payload: {
          name: item.name,
          muscleGroups: item.muscleGroups,
          equipment: item.equipment,
          origin: "library",
          trackingMode: item.trackingMode,
        },
      });
    }
  });
}

export async function listPrograms() {
  const db = await getDb();
  return db.getAllAsync<Program>(
    "SELECT * FROM programs WHERE status = 'active' ORDER BY sort_order ASC, name ASC",
  );
}

export async function getProgram(id: string) {
  const db = await getDb();
  return db.getFirstAsync<Program>("SELECT * FROM programs WHERE id = ?", id);
}

export async function createProgram(name: string) {
  const db = await getDb();
  const id = createId("prog");
  const now = Date.now();
  const count = await db.getFirstAsync<{ c: number }>(
    "SELECT COUNT(*) as c FROM programs",
  );
  const sortOrder = count?.c ?? 0;
  await db.runAsync(
    `INSERT INTO programs (id, name, status, description, sort_order, updated_at, dirty)
     VALUES (?, ?, 'active', NULL, ?, ?, 1)`,
    id,
    name,
    sortOrder,
    now,
  );
  await enqueueSync({
    entityType: "program",
    entityLocalId: id,
    operation: "upsert",
    payload: { name, status: "active", description: null, sortOrder },
  });
  return id;
}

export async function listSessions(programId: string) {
  const db = await getDb();
  return db.getAllAsync<SessionTemplate>(
    "SELECT * FROM session_templates WHERE program_id = ? ORDER BY sort_order ASC",
    programId,
  );
}

export async function getSession(id: string) {
  const db = await getDb();
  return db.getFirstAsync<SessionTemplate>(
    "SELECT * FROM session_templates WHERE id = ?",
    id,
  );
}

export async function createSession(programId: string, name: string) {
  const db = await getDb();
  const id = createId("sess");
  const now = Date.now();
  const count = await db.getFirstAsync<{ c: number }>(
    "SELECT COUNT(*) as c FROM session_templates WHERE program_id = ?",
    programId,
  );
  const sortOrder = count?.c ?? 0;
  await db.runAsync(
    `INSERT INTO session_templates
      (id, program_id, name, sort_order, schedule_day, updated_at, dirty)
     VALUES (?, ?, ?, ?, NULL, ?, 1)`,
    id,
    programId,
    name,
    sortOrder,
    now,
  );
  await enqueueSync({
    entityType: "sessionTemplate",
    entityLocalId: id,
    operation: "upsert",
    payload: {
      programLocalId: programId,
      name,
      sortOrder,
      scheduleDay: null,
    },
  });
  return id;
}

export async function listExercises() {
  const db = await getDb();
  return db.getAllAsync<Exercise>(
    "SELECT * FROM exercises ORDER BY origin DESC, name ASC",
  );
}

export async function createCustomExercise(
  name: string,
  trackingMode: "reps" | "duration",
) {
  const db = await getDb();
  const id = createId("ex");
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO exercises
      (id, name, description, muscle_groups, equipment, origin, tracking_mode, updated_at, dirty)
     VALUES (?, ?, NULL, NULL, NULL, 'custom', ?, ?, 1)`,
    id,
    name,
    trackingMode,
    now,
  );
  await enqueueSync({
    entityType: "exercise",
    entityLocalId: id,
    operation: "upsert",
    payload: {
      name,
      origin: "custom",
      trackingMode,
    },
  });
  return id;
}

export async function listWorkoutExercises(sessionId: string) {
  const db = await getDb();
  return db.getAllAsync<WorkoutExercise>(
    `SELECT we.*, e.name as exercise_name
     FROM workout_exercises we
     JOIN exercises e ON e.id = we.exercise_id
     WHERE we.session_id = ?
     ORDER BY we.sort_order ASC`,
    sessionId,
  );
}

export async function addWorkoutExercise(input: {
  sessionId: string;
  exerciseId: string;
  trackingMode: "reps" | "duration";
  sets: number;
  targetReps?: number;
  targetDurationSec?: number;
  loadKg?: number;
  restSec: number;
}) {
  const db = await getDb();
  const id = createId("we");
  const now = Date.now();
  const count = await db.getFirstAsync<{ c: number }>(
    "SELECT COUNT(*) as c FROM workout_exercises WHERE session_id = ?",
    input.sessionId,
  );
  const sortOrder = count?.c ?? 0;
  await db.runAsync(
    `INSERT INTO workout_exercises
      (id, session_id, exercise_id, sort_order, tracking_mode, sets, target_reps,
       target_duration_sec, load_kg, rest_sec, updated_at, dirty)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    id,
    input.sessionId,
    input.exerciseId,
    sortOrder,
    input.trackingMode,
    input.sets,
    input.targetReps ?? null,
    input.targetDurationSec ?? null,
    input.loadKg ?? null,
    input.restSec,
    now,
  );
  await enqueueSync({
    entityType: "workoutExercise",
    entityLocalId: id,
    operation: "upsert",
    payload: {
      sessionLocalId: input.sessionId,
      exerciseLocalId: input.exerciseId,
      sortOrder,
      trackingMode: input.trackingMode,
      sets: input.sets,
      targetReps: input.targetReps ?? null,
      targetDurationSec: input.targetDurationSec ?? null,
      loadKg: input.loadKg ?? null,
      restSec: input.restSec,
    },
  });
  return id;
}

export async function updateWorkoutExercise(
  id: string,
  patch: {
    sets?: number;
    targetReps?: number | null;
    targetDurationSec?: number | null;
    loadKg?: number | null;
    restSec?: number;
  },
) {
  const db = await getDb();
  const current = await db.getFirstAsync<WorkoutExercise>(
    "SELECT * FROM workout_exercises WHERE id = ?",
    id,
  );
  if (!current) return;

  const sets = Math.max(1, patch.sets ?? current.sets);
  const targetReps =
    patch.targetReps === undefined ? (current.target_reps ?? null) : patch.targetReps;
  const targetDurationSec =
    patch.targetDurationSec === undefined
      ? (current.target_duration_sec ?? null)
      : patch.targetDurationSec;
  const loadKg = patch.loadKg === undefined ? (current.load_kg ?? null) : patch.loadKg;
  const restSec = Math.max(0, patch.restSec ?? current.rest_sec);
  const now = Date.now();

  await db.runAsync(
    `UPDATE workout_exercises
     SET sets = ?, target_reps = ?, target_duration_sec = ?, load_kg = ?, rest_sec = ?, updated_at = ?, dirty = 1
     WHERE id = ?`,
    sets,
    targetReps,
    targetDurationSec,
    loadKg,
    restSec,
    now,
    id,
  );
  await enqueueSync({
    entityType: "workoutExercise",
    entityLocalId: id,
    operation: "upsert",
    payload: {
      sessionLocalId: current.session_id,
      exerciseLocalId: current.exercise_id,
      sortOrder: current.sort_order,
      trackingMode: current.tracking_mode,
      sets,
      targetReps,
      targetDurationSec,
      loadKg,
      restSec,
    },
  });
}

export async function deleteWorkoutExercise(id: string) {
  const db = await getDb();
  await db.runAsync("DELETE FROM workout_exercises WHERE id = ?", id);
  await enqueueSync({
    entityType: "workoutExercise",
    entityLocalId: id,
    operation: "delete",
    payload: {},
  });
}

export async function getNextSession() {
  const db = await getDb();
  const sessions = await db.getAllAsync<
    SessionTemplate & { program_name: string }
  >(
    `SELECT s.*, p.name as program_name
     FROM session_templates s
     JOIN programs p ON p.id = s.program_id
     WHERE p.status = 'active'
       AND EXISTS (
         SELECT 1 FROM workout_exercises we WHERE we.session_id = s.id
       )
     ORDER BY p.sort_order ASC, p.name ASC, s.sort_order ASC, s.name ASC`,
  );
  if (sessions.length === 0) return null;

  const last = await db.getFirstAsync<{ session_template_id: string | null }>(
    `SELECT session_template_id
     FROM workout_logs
     WHERE status = 'completed' AND session_template_id IS NOT NULL
     ORDER BY completed_at DESC
     LIMIT 1`,
  );
  if (!last?.session_template_id) return sessions[0];

  const lastSession = sessions.find(
    (session) => session.id === last.session_template_id,
  );
  const pool = lastSession
    ? sessions.filter((session) => session.program_id === lastSession.program_id)
    : sessions;
  const index = pool.findIndex(
    (session) => session.id === last.session_template_id,
  );
  if (index === -1) return pool[0] ?? sessions[0];
  return pool[(index + 1) % pool.length] ?? sessions[0];
}

export async function listPendingRecommendations() {
  const db = await getDb();
  return db.getAllAsync<Recommendation>(
    `SELECT r.*, e.name as exercise_name
     FROM recommendations r
     JOIN exercises e ON e.id = r.exercise_id
     WHERE r.status = 'pending'
     ORDER BY r.updated_at DESC`,
  );
}

export async function updateRecommendationStatus(
  id: string,
  status: Recommendation["status"],
  proposedValue?: number,
) {
  const db = await getDb();
  const now = Date.now();
  if (proposedValue !== undefined) {
    await db.runAsync(
      `UPDATE recommendations
       SET status = ?, proposed_value = ?, updated_at = ?, dirty = 1
       WHERE id = ?`,
      status,
      proposedValue,
      now,
      id,
    );
  } else {
    await db.runAsync(
      `UPDATE recommendations
       SET status = ?, updated_at = ?, dirty = 1
       WHERE id = ?`,
      status,
      now,
      id,
    );
  }

  const row = await db.getFirstAsync<Recommendation>(
    "SELECT * FROM recommendations WHERE id = ?",
    id,
  );
  if (!row) return;

  if (status === "accepted" || status === "edited") {
    await applyRecommendationToTargets(row);
  }

  await enqueueSync({
    entityType: "recommendation",
    entityLocalId: id,
    operation: "upsert",
    payload: {
      exerciseLocalId: row.exercise_id,
      workoutExerciseLocalId: row.workout_exercise_id,
      field: row.field,
      currentValue: row.current_value,
      proposedValue: row.proposed_value,
      reason: row.reason,
      status,
      ruleVersion: row.rule_version,
    },
  });
}

async function applyRecommendationToTargets(row: Recommendation) {
  const db = await getDb();
  if (!row.workout_exercise_id) return;
  const column =
    row.field === "loadKg"
      ? "load_kg"
      : row.field === "targetReps"
        ? "target_reps"
        : row.field === "targetDurationSec"
          ? "target_duration_sec"
          : "sets";
  const now = Date.now();
  await db.runAsync(
    `UPDATE workout_exercises SET ${column} = ?, updated_at = ?, dirty = 1 WHERE id = ?`,
    row.proposed_value,
    now,
    row.workout_exercise_id,
  );

  const exercise = await db.getFirstAsync<WorkoutExercise>(
    "SELECT * FROM workout_exercises WHERE id = ?",
    row.workout_exercise_id,
  );
  if (!exercise) return;

  await enqueueSync({
    entityType: "workoutExercise",
    entityLocalId: exercise.id,
    operation: "upsert",
    payload: {
      sessionLocalId: exercise.session_id,
      exerciseLocalId: exercise.exercise_id,
      sortOrder: exercise.sort_order,
      trackingMode: exercise.tracking_mode,
      sets: exercise.sets,
      targetReps: exercise.target_reps ?? null,
      targetDurationSec: exercise.target_duration_sec ?? null,
      loadKg: exercise.load_kg ?? null,
      restSec: exercise.rest_sec,
    },
  });
}

export async function listRecentWorkoutLogs(limit = 10) {
  const db = await getDb();
  return db.getAllAsync<{
    id: string;
    status: string;
    started_at: number;
    completed_at?: number | null;
    session_name?: string | null;
  }>(
    `SELECT l.id, l.status, l.started_at, l.completed_at, s.name as session_name
     FROM workout_logs l
     LEFT JOIN session_templates s ON s.id = l.session_template_id
     WHERE l.status IN ('completed', 'in_progress')
     ORDER BY l.started_at DESC
     LIMIT ?`,
    limit,
  );
}

export async function saveActiveSession(payload: unknown) {
  const db = await getDb();
  await db.runAsync("DELETE FROM active_session");
  await db.runAsync(
    "INSERT INTO active_session (id, payload, updated_at) VALUES ('current', ?, ?)",
    JSON.stringify(payload),
    Date.now(),
  );
}

export async function loadActiveSession<T>() {
  const db = await getDb();
  const row = await db.getFirstAsync<{ payload: string }>(
    "SELECT payload FROM active_session WHERE id = 'current'",
  );
  if (!row) return null;
  return JSON.parse(row.payload) as T;
}

export async function clearActiveSession() {
  const db = await getDb();
  await db.runAsync("DELETE FROM active_session");
}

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

  const formatter = new Intl.DateTimeFormat(undefined, {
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
     ORDER BY l.started_at ASC
     LIMIT ?`,
    exerciseId,
    limit,
  );

  const formatter = new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  });

  return rows.map((row) => ({
    at: row.started_at,
    label: formatter.format(row.started_at),
    loadKg: row.load_kg,
  }));
}

export async function listPersonalRecords(
  limit = 8,
): Promise<PersonalRecord[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    exercise_id: string;
    exercise_name: string;
    load_kg: number;
    at: number;
  }>(
    `SELECT s.exercise_id,
            e.name as exercise_name,
            MAX(s.load_kg) as load_kg,
            MAX(l.started_at) as at
     FROM set_logs s
     JOIN exercises e ON e.id = s.exercise_id
     JOIN workout_logs l ON l.id = s.workout_log_id
     WHERE s.status = 'completed'
       AND s.load_kg IS NOT NULL
       AND s.load_kg > 0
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
  const formatter = new Intl.DateTimeFormat(undefined, { weekday: "narrow" });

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

export type ProgramSummary = Program & { session_count: number };

/** Read-only: active programs with their number of sessions (for list cards). */
export async function listProgramSummaries() {
  const db = await getDb();
  return db.getAllAsync<ProgramSummary>(
    `SELECT p.*, (
       SELECT COUNT(*) FROM session_templates s WHERE s.program_id = p.id
     ) AS session_count
     FROM programs p
     WHERE p.status = 'active'
     ORDER BY p.sort_order ASC, p.name ASC`,
  );
}

export type SessionSummary = SessionTemplate & { exercise_count: number };

/** Read-only: sessions of a program with their number of exercises. */
export async function listSessionSummaries(programId: string) {
  const db = await getDb();
  return db.getAllAsync<SessionSummary>(
    `SELECT s.*, (
       SELECT COUNT(*) FROM workout_exercises we WHERE we.session_id = s.id
     ) AS exercise_count
     FROM session_templates s
     WHERE s.program_id = ?
     ORDER BY s.sort_order ASC`,
    programId,
  );
}
