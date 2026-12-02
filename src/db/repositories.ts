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

/** Seed the static exercise library into SQLite only — never sync to Convex. */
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
         VALUES (?, ?, NULL, ?, ?, 'library', ?, ?, 0)`,
        id,
        item.name,
        JSON.stringify(item.muscleGroups),
        item.equipment,
        item.trackingMode,
        now,
      );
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

/** Deletes a session template and its workout exercises locally + via sync. History logs stay. */
export async function deleteSessionTemplate(id: string) {
  const db = await getDb();
  const exercises = await db.getAllAsync<{ id: string }>(
    "SELECT id FROM workout_exercises WHERE session_id = ?",
    id,
  );
  await db.runAsync("DELETE FROM session_templates WHERE id = ?", id);
  for (const exercise of exercises) {
    await enqueueSync({
      entityType: "workoutExercise",
      entityLocalId: exercise.id,
      operation: "delete",
      payload: {},
    });
  }
  await enqueueSync({
    entityType: "sessionTemplate",
    entityLocalId: id,
    operation: "delete",
    payload: {},
  });
}

/** Deletes a program and all of its sessions/exercises locally + via sync. History logs stay. */
export async function deleteProgram(id: string) {
  const db = await getDb();
  const sessions = await db.getAllAsync<{ id: string }>(
    "SELECT id FROM session_templates WHERE program_id = ?",
    id,
  );
  for (const session of sessions) {
    await deleteSessionTemplate(session.id);
  }
  await db.runAsync("DELETE FROM programs WHERE id = ?", id);
  await enqueueSync({
    entityType: "program",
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

export async function countPendingRecommendations() {
  const db = await getDb();
  const row = await db.getFirstAsync<{ c: number }>(
    "SELECT COUNT(*) as c FROM recommendations WHERE status = 'pending'",
  );
  return row?.c ?? 0;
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

export type {
  WeeklyVolumePoint,
  LoadTrendPoint,
  PersonalRecord,
  ProgressSnapshot,
  WeekDayActivity,
} from "@/db/progress";

export {
  getProgressSnapshot,
  listWeeklyVolume,
  listTopExercisesForTrends,
  listExerciseLoadTrend,
  listPersonalRecords,
  listWeekActivity,
} from "@/db/progress";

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
