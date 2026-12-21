import { getDb } from "@/db/client";
import { createId } from "@/lib/id";
import { LIBRARY_EXERCISES } from "@/data/library";
import {
  WARMUP_EXERCISES,
  WARMUP_REST_SEC,
  warmupExerciseId,
} from "@/data/warmup-library";
import {
  DEFAULT_WARMUP_CONFIG,
  normalizeWarmupConfig,
  warmupConfigFromRow,
  type WarmupConfig,
} from "@/domain/warmup/config";
import { normalizeLoadKg } from "@/domain/load";
import { t } from "@/i18n";
import { enqueueSync } from "@/domain/sync/queue";
import {
  endOfLocalDay,
  formatLocalDate,
  parseLocalDate,
  parseWeekdays,
  serializeWeekdays,
  startOfLocalDay,
  todayWeekdayIndex,
  type WeekdayIndex,
} from "@/lib/weekdays";
import {
  normalizeScheduleMode,
  type ScheduleMode,
} from "@/lib/schedule-mode";
import { estimateConfiguredSessionDurationSec } from "@/lib/session-duration";
import { resyncSessionReminders } from "@/lib/session-reminders";
import type { ActiveSetState } from "@/domain/session/runtime";

export type { ScheduleMode };

export type Program = {
  id: string;
  name: string;
  status: "active" | "archived";
  description?: string | null;
  sort_order: number;
  schedule_mode: ScheduleMode;
};

function programSyncPayload(program: Program) {
  return {
    name: program.name,
    status: program.status,
    description: program.description ?? null,
    sortOrder: program.sort_order,
    scheduleMode: normalizeScheduleMode(program.schedule_mode),
  };
}

export type SessionTemplate = {
  id: string;
  program_id: string;
  name: string;
  sort_order: number;
  /** JSON array of Monday-first weekday indexes, or null. */
  schedule_weekdays?: string | null;
  warmup_enabled?: number | null;
  warmup_duration_min?: number | null;
  warmup_type?: string | null;
  warmup_band?: number | null;
  warmup_rope?: number | null;
};

export function sessionWarmupConfig(session: SessionTemplate): WarmupConfig {
  return warmupConfigFromRow(session);
}

export function sessionTemplateSyncPayload(session: SessionTemplate) {
  const warmup = warmupConfigFromRow(session);
  return {
    programLocalId: session.program_id,
    name: session.name,
    sortOrder: session.sort_order,
    scheduleWeekdays: session.schedule_weekdays
      ? parseWeekdays(session.schedule_weekdays)
      : null,
    warmupEnabled: warmup.enabled,
    warmupDurationMin: warmup.durationMin,
    warmupType: warmup.type,
    warmupBand: warmup.band,
    warmupRope: warmup.rope,
  };
}

export type ExerciseOrigin = "library" | "custom" | "warmup";

export type WorkoutSection = "warmup" | "main";

export type Exercise = {
  id: string;
  name: string;
  tracking_mode: "reps" | "duration";
  origin: ExerciseOrigin;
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
  section: WorkoutSection;
  exercise_name?: string;
};

export function normalizeWorkoutSection(
  value: string | null | undefined,
): WorkoutSection {
  return value === "warmup" ? "warmup" : "main";
}

function workoutExerciseSyncPayload(row: {
  session_id: string;
  exercise_id: string;
  sort_order: number;
  tracking_mode: "reps" | "duration";
  sets: number;
  target_reps?: number | null;
  target_duration_sec?: number | null;
  load_kg?: number | null;
  rest_sec: number;
  section?: string | null;
}) {
  return {
    sessionLocalId: row.session_id,
    exerciseLocalId: row.exercise_id,
    sortOrder: row.sort_order,
    trackingMode: row.tracking_mode,
    sets: row.sets,
    targetReps: row.target_reps ?? null,
    targetDurationSec: row.target_duration_sec ?? null,
    loadKg: row.load_kg ?? null,
    restSec: row.rest_sec,
    section: normalizeWorkoutSection(row.section),
  };
}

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
  const keep = new Set(
    LIBRARY_EXERCISES.map((item) => item.name.toLowerCase()),
  );
  const byName = new Map(
    LIBRARY_EXERCISES.map((item) => [item.name.toLowerCase(), item]),
  );
  const existing = await db.getAllAsync<{ id: string; name: string }>(
    "SELECT id, name FROM exercises WHERE origin = 'library'",
  );
  const have = new Set(existing.map((row) => row.name.toLowerCase()));
  const missing = LIBRARY_EXERCISES.filter(
    (item) => !have.has(item.name.toLowerCase()),
  );
  const stale = existing.filter((row) => !keep.has(row.name.toLowerCase()));
  const refresh = existing.filter((row) => keep.has(row.name.toLowerCase()));

  if (missing.length === 0 && stale.length === 0 && refresh.length === 0) {
    return;
  }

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

    for (const row of refresh) {
      const item = byName.get(row.name.toLowerCase());
      if (!item) continue;
      await db.runAsync(
        `UPDATE exercises
         SET name = ?, muscle_groups = ?, equipment = ?, tracking_mode = ?, updated_at = ?
         WHERE id = ?`,
        item.name,
        JSON.stringify(item.muscleGroups),
        item.equipment,
        item.trackingMode,
        now,
        row.id,
      );
    }

    // Drop curated-library extras that are not used by templates, logs, or recs.
    for (const row of stale) {
      const used = await db.getFirstAsync<{ c: number }>(
        `SELECT
           (SELECT COUNT(*) FROM workout_exercises WHERE exercise_id = ?) +
           (SELECT COUNT(*) FROM set_logs WHERE exercise_id = ?) +
           (SELECT COUNT(*) FROM recommendations WHERE exercise_id = ?) AS c`,
        row.id,
        row.id,
        row.id,
      );
      if ((used?.c ?? 0) > 0) continue;
      await db.runAsync("DELETE FROM exercises WHERE id = ?", row.id);
    }
  });
}

async function sessionInProgress() {
  const db = await getDb();
  const row = await db.getFirstAsync<{ payload: string }>(
    "SELECT payload FROM active_session LIMIT 1",
  );
  if (!row?.payload) return false;
  try {
    const state = JSON.parse(row.payload) as { phase?: string };
    return state.phase !== "done";
  } catch {
    return false;
  }
}

/** Point local warm-up history at stable catalog ids. Skipped mid-workout. */
export async function remapWarmupExerciseIds() {
  if (await sessionInProgress()) return;
  const db = await getDb();
  const existing = await db.getAllAsync<{ id: string; name: string }>(
    "SELECT id, name FROM exercises WHERE origin = 'warmup'",
  );
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    for (const row of existing) {
      const nextId = warmupExerciseId(row.name);
      if (row.id === nextId) continue;
      const target = await db.getFirstAsync<{ id: string }>(
        "SELECT id FROM exercises WHERE id = ?",
        nextId,
      );
      if (!target) {
        await db.runAsync(
          `INSERT INTO exercises
            (id, name, description, muscle_groups, equipment, origin, tracking_mode, updated_at, dirty)
           SELECT ?, name, description, muscle_groups, equipment, origin, tracking_mode, ?, 0
           FROM exercises WHERE id = ?`,
          nextId,
          now,
          row.id,
        );
      }
      await db.runAsync(
        "UPDATE workout_exercises SET exercise_id = ? WHERE exercise_id = ?",
        nextId,
        row.id,
      );
      await db.runAsync(
        "UPDATE set_logs SET exercise_id = ? WHERE exercise_id = ?",
        nextId,
        row.id,
      );
      await db.runAsync(
        "UPDATE recommendations SET exercise_id = ? WHERE exercise_id = ?",
        nextId,
        row.id,
      );
      await db.runAsync("DELETE FROM exercises WHERE id = ?", row.id);
    }
  });
}

/** Seed the static warm-up catalog into SQLite only — never sync to Convex. */
export async function seedWarmupExercises() {
  const db = await getDb();
  const keep = new Set(
    WARMUP_EXERCISES.map((item) => item.name.toLowerCase()),
  );
  const byName = new Map(
    WARMUP_EXERCISES.map((item) => [item.name.toLowerCase(), item]),
  );
  const existing = await db.getAllAsync<{ id: string; name: string }>(
    "SELECT id, name FROM exercises WHERE origin = 'warmup'",
  );
  const have = new Set(existing.map((row) => row.name.toLowerCase()));
  const missing = WARMUP_EXERCISES.filter(
    (item) => !have.has(item.name.toLowerCase()),
  );
  const stale = existing.filter((row) => !keep.has(row.name.toLowerCase()));
  const refresh = existing.filter((row) => keep.has(row.name.toLowerCase()));

  const now = Date.now();
  if (missing.length > 0 || stale.length > 0 || refresh.length > 0) {
    await db.withTransactionAsync(async () => {
      for (const item of missing) {
        await db.runAsync(
          `INSERT INTO exercises
            (id, name, description, muscle_groups, equipment, origin, tracking_mode, updated_at, dirty)
           VALUES (?, ?, NULL, ?, ?, 'warmup', 'duration', ?, 0)`,
          warmupExerciseId(item.name),
          item.name,
          JSON.stringify(item.muscleGroups),
          item.equipment,
          now,
        );
      }

      for (const row of refresh) {
        const item = byName.get(row.name.toLowerCase());
        if (!item) continue;
        await db.runAsync(
          `UPDATE exercises
           SET name = ?, muscle_groups = ?, equipment = ?, tracking_mode = 'duration', updated_at = ?
           WHERE id = ?`,
          item.name,
          JSON.stringify(item.muscleGroups),
          item.equipment,
          now,
          row.id,
        );
      }

      for (const row of stale) {
        const used = await db.getFirstAsync<{ c: number }>(
          `SELECT
             (SELECT COUNT(*) FROM workout_exercises WHERE exercise_id = ?) +
             (SELECT COUNT(*) FROM set_logs WHERE exercise_id = ?) +
             (SELECT COUNT(*) FROM recommendations WHERE exercise_id = ?) AS c`,
          row.id,
          row.id,
          row.id,
        );
        if ((used?.c ?? 0) > 0) continue;
        await db.runAsync("DELETE FROM exercises WHERE id = ?", row.id);
      }
    });
  }

  await remapWarmupExerciseIds();
}

export async function listPrograms() {
  const db = await getDb();
  const rows = await db.getAllAsync<Program>(
    "SELECT * FROM programs WHERE status = 'active' ORDER BY sort_order ASC, name ASC",
  );
  return rows.map((row) => ({
    ...row,
    schedule_mode: normalizeScheduleMode(row.schedule_mode),
  }));
}

export async function getProgram(id: string) {
  const db = await getDb();
  const row = await db.getFirstAsync<Program>(
    "SELECT * FROM programs WHERE id = ?",
    id,
  );
  if (!row) return null;
  return {
    ...row,
    schedule_mode: normalizeScheduleMode(row.schedule_mode),
  };
}

export async function createProgram(
  name: string,
  scheduleMode: ScheduleMode = "rotation",
) {
  const db = await getDb();
  const id = createId("prog");
  const now = Date.now();
  const mode = normalizeScheduleMode(scheduleMode);
  const count = await db.getFirstAsync<{ c: number }>(
    "SELECT COUNT(*) as c FROM programs",
  );
  const sortOrder = count?.c ?? 0;
  await db.runAsync(
    `INSERT INTO programs
      (id, name, status, description, sort_order, schedule_mode, updated_at, dirty)
     VALUES (?, ?, 'active', NULL, ?, ?, ?, 1)`,
    id,
    name,
    sortOrder,
    mode,
    now,
  );
  await enqueueSync({
    entityType: "program",
    entityLocalId: id,
    operation: "upsert",
    payload: {
      name,
      status: "active",
      description: null,
      sortOrder,
      scheduleMode: mode,
    },
  });
  return id;
}

/** Switch weekly ↔ rotation. Clearing weekdays when moving to rotation. */
export async function updateProgramScheduleMode(
  id: string,
  scheduleMode: ScheduleMode,
) {
  const db = await getDb();
  const current = await getProgram(id);
  if (!current) return;
  const mode = normalizeScheduleMode(scheduleMode);
  if (normalizeScheduleMode(current.schedule_mode) === mode) return;

  const now = Date.now();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE programs
       SET schedule_mode = ?, updated_at = ?, dirty = 1
       WHERE id = ?`,
      mode,
      now,
      id,
    );

    if (mode === "rotation") {
      const sessions = await db.getAllAsync<SessionTemplate>(
        "SELECT * FROM session_templates WHERE program_id = ?",
        id,
      );
      for (const session of sessions) {
        if (!session.schedule_weekdays) continue;
        await db.runAsync(
          `UPDATE session_templates
           SET schedule_weekdays = NULL, updated_at = ?, dirty = 1
           WHERE id = ?`,
          now,
          session.id,
        );
        await enqueueSync({
          entityType: "sessionTemplate",
          entityLocalId: session.id,
          operation: "upsert",
          payload: sessionTemplateSyncPayload({
            ...session,
            schedule_weekdays: null,
          }),
        });
      }
    }
  });

  const updated: Program = { ...current, schedule_mode: mode };
  await enqueueSync({
    entityType: "program",
    entityLocalId: id,
    operation: "upsert",
    payload: programSyncPayload(updated),
  });
  void resyncSessionReminders();
}

export async function getSession(id: string) {
  const db = await getDb();
  return db.getFirstAsync<SessionTemplate>(
    "SELECT * FROM session_templates WHERE id = ?",
    id,
  );
}

export async function createSession(
  programId: string,
  name: string,
  weekdays: number[] = [],
  warmup?: Partial<WarmupConfig>,
) {
  const db = await getDb();
  const program = await getProgram(programId);
  if (!program) throw new Error("Program not found");
  const mode = normalizeScheduleMode(program.schedule_mode);
  const resolvedWeekdays = mode === "rotation" ? [] : weekdays;
  if (mode === "weekly" && serializeWeekdays(resolvedWeekdays) == null) {
    throw new Error("Weekly programs require at least one weekday per session");
  }

  const id = createId("sess");
  const now = Date.now();
  const count = await db.getFirstAsync<{ c: number }>(
    "SELECT COUNT(*) as c FROM session_templates WHERE program_id = ?",
    programId,
  );
  const sortOrder = count?.c ?? 0;
  const serialized = serializeWeekdays(resolvedWeekdays);
  const warmupConfig = normalizeWarmupConfig({
    ...DEFAULT_WARMUP_CONFIG,
    ...warmup,
    enabled: warmup?.enabled === true,
  });
  await db.runAsync(
    `INSERT INTO session_templates
      (id, program_id, name, sort_order, schedule_weekdays,
       warmup_enabled, warmup_duration_min, warmup_type, warmup_band, warmup_rope,
       updated_at, dirty)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    id,
    programId,
    name,
    sortOrder,
    serialized,
    warmupConfig.enabled ? 1 : 0,
    warmupConfig.durationMin,
    warmupConfig.type,
    warmupConfig.band ? 1 : 0,
    warmupConfig.rope ? 1 : 0,
    now,
  );
  const created = await getSession(id);
  await enqueueSync({
    entityType: "sessionTemplate",
    entityLocalId: id,
    operation: "upsert",
    payload: sessionTemplateSyncPayload(
      created ?? {
        id,
        program_id: programId,
        name,
        sort_order: sortOrder,
        schedule_weekdays: serialized,
        warmup_enabled: warmupConfig.enabled ? 1 : 0,
        warmup_duration_min: warmupConfig.durationMin,
        warmup_type: warmupConfig.type,
        warmup_band: warmupConfig.band ? 1 : 0,
        warmup_rope: warmupConfig.rope ? 1 : 0,
      },
    ),
  });
  void resyncSessionReminders();
  return id;
}

export async function setProgramStatus(
  id: string,
  status: "active" | "archived",
) {
  const db = await getDb();
  const current = await getProgram(id);
  if (!current) return;
  const now = Date.now();
  await db.runAsync(
    `UPDATE programs SET status = ?, updated_at = ?, dirty = 1 WHERE id = ?`,
    status,
    now,
    id,
  );
  await enqueueSync({
    entityType: "program",
    entityLocalId: id,
    operation: "upsert",
    payload: programSyncPayload({ ...current, status }),
  });
  void resyncSessionReminders();
}

export async function updateSession(
  sessionId: string,
  input: { name: string; weekdays: number[]; warmup?: Partial<WarmupConfig> },
) {
  const db = await getDb();
  const current = await getSession(sessionId);
  if (!current) return;
  const name = input.name.trim();
  if (!name) return;
  const program = await getProgram(current.program_id);
  const mode = normalizeScheduleMode(program?.schedule_mode);
  const resolvedWeekdays = mode === "rotation" ? [] : input.weekdays;
  if (mode === "weekly" && serializeWeekdays(resolvedWeekdays) == null) {
    throw new Error("Weekly programs require at least one weekday per session");
  }
  const serialized = serializeWeekdays(resolvedWeekdays);
  const warmupConfig = normalizeWarmupConfig({
    ...warmupConfigFromRow(current),
    ...input.warmup,
  });
  const now = Date.now();
  await db.runAsync(
    `UPDATE session_templates
     SET name = ?, schedule_weekdays = ?,
         warmup_enabled = ?, warmup_duration_min = ?, warmup_type = ?,
         warmup_band = ?, warmup_rope = ?,
         updated_at = ?, dirty = 1
     WHERE id = ?`,
    name,
    serialized,
    warmupConfig.enabled ? 1 : 0,
    warmupConfig.durationMin,
    warmupConfig.type,
    warmupConfig.band ? 1 : 0,
    warmupConfig.rope ? 1 : 0,
    now,
    sessionId,
  );
  const updated = await getSession(sessionId);
  await enqueueSync({
    entityType: "sessionTemplate",
    entityLocalId: sessionId,
    operation: "upsert",
    payload: sessionTemplateSyncPayload(
      updated ?? {
        ...current,
        name,
        schedule_weekdays: serialized,
        warmup_enabled: warmupConfig.enabled ? 1 : 0,
        warmup_duration_min: warmupConfig.durationMin,
        warmup_type: warmupConfig.type,
        warmup_band: warmupConfig.band ? 1 : 0,
        warmup_rope: warmupConfig.rope ? 1 : 0,
      },
    ),
  });
  void resyncSessionReminders();
}

/**
 * Save only the warm-up settings, so it works even on a weekly session that
 * has no days yet.
 */
export async function updateSessionWarmup(
  sessionId: string,
  warmup: WarmupConfig,
) {
  const db = await getDb();
  const config = normalizeWarmupConfig(warmup);
  await db.runAsync(
    `UPDATE session_templates
     SET warmup_enabled = ?, warmup_duration_min = ?, warmup_type = ?,
         warmup_band = ?, warmup_rope = ?, updated_at = ?, dirty = 1
     WHERE id = ?`,
    config.enabled ? 1 : 0,
    config.durationMin,
    config.type,
    config.band ? 1 : 0,
    config.rope ? 1 : 0,
    Date.now(),
    sessionId,
  );
  const updated = await getSession(sessionId);
  if (!updated) return;
  await enqueueSync({
    entityType: "sessionTemplate",
    entityLocalId: sessionId,
    operation: "upsert",
    payload: sessionTemplateSyncPayload(updated),
  });
}

export async function listExercises() {
  const db = await getDb();
  return db.getAllAsync<Exercise>(
    `SELECT * FROM exercises
     WHERE origin != 'warmup'
     ORDER BY origin ASC, name COLLATE NOCASE ASC`,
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
  const rows = await db.getAllAsync<WorkoutExercise>(
    `SELECT we.*, e.name as exercise_name
     FROM workout_exercises we
     JOIN exercises e ON e.id = we.exercise_id
     WHERE we.session_id = ?
     ORDER BY CASE we.section WHEN 'warmup' THEN 0 ELSE 1 END, we.sort_order ASC`,
    sessionId,
  );
  return rows.map((row) => ({
    ...row,
    section: normalizeWorkoutSection(row.section),
  }));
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
  section?: WorkoutSection;
}) {
  const db = await getDb();
  const id = createId("we");
  const now = Date.now();
  const section = normalizeWorkoutSection(input.section);
  const isWarmup = section === "warmup";
  const trackingMode = isWarmup ? "duration" : input.trackingMode;
  const sets = isWarmup ? 1 : input.sets;
  const targetReps = isWarmup ? null : (input.targetReps ?? null);
  const targetDurationSec = isWarmup
    ? (input.targetDurationSec ?? 30)
    : (input.targetDurationSec ?? null);
  const loadKg = isWarmup ? null : normalizeLoadKg(input.loadKg);
  const restSec = isWarmup
    ? (input.restSec ?? WARMUP_REST_SEC)
    : input.restSec;
  // MAX + 1 (not COUNT) so deleting a middle row never causes duplicate order.
  const last = await db.getFirstAsync<{ m: number | null }>(
    `SELECT MAX(sort_order) as m FROM workout_exercises
     WHERE session_id = ? AND section = ?`,
    input.sessionId,
    section,
  );
  const sortOrder = (last?.m ?? -1) + 1;
  await db.runAsync(
    `INSERT INTO workout_exercises
      (id, session_id, exercise_id, sort_order, tracking_mode, sets, target_reps,
       target_duration_sec, load_kg, rest_sec, section, updated_at, dirty)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    id,
    input.sessionId,
    input.exerciseId,
    sortOrder,
    trackingMode,
    sets,
    targetReps,
    targetDurationSec,
    loadKg,
    restSec,
    section,
    now,
  );
  await enqueueSync({
    entityType: "workoutExercise",
    entityLocalId: id,
    operation: "upsert",
    payload: workoutExerciseSyncPayload({
      session_id: input.sessionId,
      exercise_id: input.exerciseId,
      sort_order: sortOrder,
      tracking_mode: trackingMode,
      sets,
      target_reps: targetReps,
      target_duration_sec: targetDurationSec,
      load_kg: loadKg,
      rest_sec: restSec,
      section,
    }),
  });
  void resyncSessionReminders();
  return id;
}

/** Names from completed warm-up sets in the last few finished workouts. */
export async function listRecentWarmupNames(limitLogs = 3): Promise<string[]> {
  const db = await getDb();
  const logs = await db.getAllAsync<{ id: string }>(
    `SELECT l.id
     FROM workout_logs l
     WHERE l.status = 'completed'
       AND EXISTS (
         SELECT 1 FROM set_logs s
         WHERE s.workout_log_id = l.id
           AND s.section = 'warmup'
           AND s.status = 'completed'
       )
     ORDER BY l.completed_at DESC
     LIMIT ?`,
    limitLogs,
  );
  if (logs.length === 0) return [];
  const placeholders = logs.map(() => "?").join(", ");
  const rows = await db.getAllAsync<{ name: string }>(
    `SELECT DISTINCT e.name
     FROM set_logs s
     JOIN exercises e ON e.id = s.exercise_id
     WHERE s.workout_log_id IN (${placeholders})
       AND s.section = 'warmup'
       AND s.status = 'completed'`,
    ...logs.map((log) => log.id),
  );
  return rows.map((row) => row.name);
}

export async function updateWorkoutExercise(
  id: string,
  patch: {
    trackingMode?: "reps" | "duration";
    sets?: number;
    targetReps?: number | null;
    targetDurationSec?: number | null;
    loadKg?: number | null;
    restSec?: number;
  },
): Promise<{ rejectedCount: number }> {
  const db = await getDb();
  const current = await db.getFirstAsync<WorkoutExercise>(
    "SELECT * FROM workout_exercises WHERE id = ?",
    id,
  );
  if (!current) return { rejectedCount: 0 };

  const section = normalizeWorkoutSection(current.section);
  const isWarmup = section === "warmup";

  let trackingMode = patch.trackingMode ?? current.tracking_mode;
  let sets = Math.max(1, patch.sets ?? current.sets);
  let targetReps =
    patch.targetReps === undefined ? (current.target_reps ?? null) : patch.targetReps;
  let targetDurationSec =
    patch.targetDurationSec === undefined
      ? (current.target_duration_sec ?? null)
      : patch.targetDurationSec;
  let loadKg =
    patch.loadKg === undefined
      ? (current.load_kg ?? null)
      : normalizeLoadKg(patch.loadKg);
  let restSec = Math.max(0, patch.restSec ?? current.rest_sec);

  if (isWarmup) {
    trackingMode = "duration";
    sets = 1;
    targetReps = null;
    loadKg = null;
    if (targetDurationSec == null || targetDurationSec < 1) {
      targetDurationSec = 30;
    }
  }

  const modeChanged =
    !isWarmup &&
    patch.trackingMode != null &&
    patch.trackingMode !== current.tracking_mode;

  // Mode is per session exercise — seed a sensible target when switching.
  if (modeChanged) {
    if (trackingMode === "reps") {
      if (targetReps == null || targetReps < 1) targetReps = 8;
      if (patch.restSec === undefined && current.tracking_mode === "duration") {
        restSec = Math.max(restSec, 90);
      }
    } else {
      if (targetDurationSec == null || targetDurationSec < 1) {
        targetDurationSec = 30;
      }
      if (patch.restSec === undefined && current.tracking_mode === "reps") {
        restSec = Math.min(restSec, 45);
      }
    }
  }

  const changedFields = new Set<Recommendation["field"]>();
  if (modeChanged) {
    // Mode switch invalidates every pending suggestion for this slot.
  } else if (!isWarmup) {
    if ((current.load_kg ?? null) !== loadKg) changedFields.add("loadKg");
    if ((current.target_reps ?? null) !== targetReps) {
      changedFields.add("targetReps");
    }
    if ((current.target_duration_sec ?? null) !== targetDurationSec) {
      changedFields.add("targetDurationSec");
    }
  }

  const now = Date.now();

  await db.runAsync(
    `UPDATE workout_exercises
     SET tracking_mode = ?, sets = ?, target_reps = ?, target_duration_sec = ?, load_kg = ?, rest_sec = ?, updated_at = ?, dirty = 1
     WHERE id = ?`,
    trackingMode,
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
    payload: workoutExerciseSyncPayload({
      session_id: current.session_id,
      exercise_id: current.exercise_id,
      sort_order: current.sort_order,
      tracking_mode: trackingMode,
      sets,
      target_reps: targetReps,
      target_duration_sec: targetDurationSec,
      load_kg: loadKg,
      rest_sec: restSec,
      section,
    }),
  });

  const rejectedCount = await supersedePendingRecommendations({
    workoutExerciseId: id,
    rejectAll: modeChanged,
    fields: changedFields,
    now,
  });

  return { rejectedCount };
}

/** Reject pending recommendations that conflict with a manual prescription edit. */
async function supersedePendingRecommendations(input: {
  workoutExerciseId: string;
  rejectAll: boolean;
  fields: Set<Recommendation["field"]>;
  now: number;
}): Promise<number> {
  if (!input.rejectAll && input.fields.size === 0) return 0;

  const db = await getDb();
  const pending = await db.getAllAsync<Recommendation>(
    `SELECT * FROM recommendations
     WHERE workout_exercise_id = ? AND status = 'pending'`,
    input.workoutExerciseId,
  );
  if (pending.length === 0) return 0;

  const toReject = input.rejectAll
    ? pending
    : pending.filter((row) => input.fields.has(row.field));
  if (toReject.length === 0) return 0;

  for (const row of toReject) {
    await db.runAsync(
      `UPDATE recommendations
       SET status = 'rejected', updated_at = ?, dirty = 1
       WHERE id = ?`,
      input.now,
      row.id,
    );
    await enqueueSync({
      entityType: "recommendation",
      entityLocalId: row.id,
      operation: "upsert",
      payload: {
        exerciseLocalId: row.exercise_id,
        workoutExerciseLocalId: row.workout_exercise_id,
        field: row.field,
        currentValue: row.current_value,
        proposedValue: row.proposed_value,
        reason: row.reason,
        status: "rejected",
        ruleVersion: row.rule_version,
      },
    });
  }

  return toReject.length;
}

/** Persists a new exercise order for a session. Only rows that moved are written. */
export async function reorderWorkoutExercises(
  sessionId: string,
  orderedIds: string[],
) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    const rows = await db.getAllAsync<WorkoutExercise>(
      "SELECT * FROM workout_exercises WHERE session_id = ?",
      sessionId,
    );
    const byId = new Map(rows.map((row) => [row.id, row]));
    const now = Date.now();
    for (let index = 0; index < orderedIds.length; index += 1) {
      const row = byId.get(orderedIds[index]!);
      if (!row || row.sort_order === index) continue;
      await db.runAsync(
        "UPDATE workout_exercises SET sort_order = ?, updated_at = ?, dirty = 1 WHERE id = ?",
        index,
        now,
        row.id,
      );
      await enqueueSync({
        entityType: "workoutExercise",
        entityLocalId: row.id,
        operation: "upsert",
        payload: workoutExerciseSyncPayload({
          ...row,
          sort_order: index,
        }),
      });
    }
  });
}

/** Persists a new session order within a program. Only rows that moved are written. */
export async function reorderSessions(
  programId: string,
  orderedIds: string[],
) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    const rows = await db.getAllAsync<SessionTemplate>(
      "SELECT * FROM session_templates WHERE program_id = ?",
      programId,
    );
    const byId = new Map(rows.map((row) => [row.id, row]));
    const now = Date.now();
    for (let index = 0; index < orderedIds.length; index += 1) {
      const row = byId.get(orderedIds[index]!);
      if (!row || row.sort_order === index) continue;
      await db.runAsync(
        "UPDATE session_templates SET sort_order = ?, updated_at = ?, dirty = 1 WHERE id = ?",
        index,
        now,
        row.id,
      );
      await enqueueSync({
        entityType: "sessionTemplate",
        entityLocalId: row.id,
        operation: "upsert",
        payload: sessionTemplateSyncPayload({ ...row, sort_order: index }),
      });
    }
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
  void resyncSessionReminders();
}

/** Queues deletes for a template and its exercises. Caller owns the transaction. */
async function deleteSessionTemplateRows(id: string) {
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

/** Deletes a session template and its workout exercises locally + via sync. History logs stay. */
export async function deleteSessionTemplate(id: string) {
  const db = await getDb();
  await db.withTransactionAsync(() => deleteSessionTemplateRows(id));
  void resyncSessionReminders();
}

/** Deletes a program and all of its sessions/exercises locally + via sync. History logs stay. */
export async function deleteProgram(id: string) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    const sessions = await db.getAllAsync<{ id: string }>(
      "SELECT id FROM session_templates WHERE program_id = ?",
      id,
    );
    for (const session of sessions) {
      await deleteSessionTemplateRows(session.id);
    }
    await db.runAsync("DELETE FROM programs WHERE id = ?", id);
    await enqueueSync({
      entityType: "program",
      entityLocalId: id,
      operation: "delete",
      payload: {},
    });
  });
  void resyncSessionReminders();
}

export type NextSession = SessionTemplate & {
  program_name: string;
  exercise_count?: number;
  estimated_duration_sec?: number;
};

type DurationExerciseRow = {
  session_id: string;
  tracking_mode: "reps" | "duration";
  sets: number;
  target_reps: number | null;
  target_duration_sec: number | null;
  rest_sec: number;
  sort_order: number;
  section: string | null;
};

/** Loads prescriptions for many sessions and returns estimated duration (sec) by id. */
async function estimatedDurationsBySessionId(
  sessionIds: string[],
): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (sessionIds.length === 0) return map;

  const db = await getDb();
  const placeholders = sessionIds.map(() => "?").join(", ");
  const rows = await db.getAllAsync<DurationExerciseRow>(
    `SELECT session_id, tracking_mode, sets, target_reps, target_duration_sec,
            rest_sec, sort_order, section
     FROM workout_exercises
     WHERE session_id IN (${placeholders})
       AND COALESCE(section, 'main') = 'main'
     ORDER BY sort_order ASC`,
    ...sessionIds,
  );
  const sessions = await db.getAllAsync<SessionTemplate>(
    `SELECT * FROM session_templates WHERE id IN (${placeholders})`,
    ...sessionIds,
  );
  const configById = new Map(
    sessions.map((session) => [session.id, warmupConfigFromRow(session)]),
  );

  const bySession = new Map<string, DurationExerciseRow[]>();
  for (const row of rows) {
    const list = bySession.get(row.session_id) ?? [];
    list.push(row);
    bySession.set(row.session_id, list);
  }

  for (const id of sessionIds) {
    const rowsForSession = (bySession.get(id) ?? []).map((row) => ({
      ...row,
      section: "main" as const,
    }));
    map.set(
      id,
      estimateConfiguredSessionDurationSec(
        rowsForSession,
        configById.get(id),
      ),
    );
  }
  return map;
}

async function withEstimatedDuration<T extends { id: string }>(
  sessions: T[],
): Promise<(T & { estimated_duration_sec: number })[]> {
  const durations = await estimatedDurationsBySessionId(
    sessions.map((session) => session.id),
  );
  return sessions.map((session) => ({
    ...session,
    estimated_duration_sec: durations.get(session.id) ?? 0,
  }));
}

export async function getNextSession(): Promise<NextSession | null> {
  const db = await getDb();
  // Rotation pool only — weekly programs never participate.
  const sessions = await db.getAllAsync<NextSession>(
    `SELECT s.*, p.name as program_name,
       (SELECT COUNT(*) FROM workout_exercises we
        WHERE we.session_id = s.id AND we.section = 'main') AS exercise_count
     FROM session_templates s
     JOIN programs p ON p.id = s.program_id
     WHERE p.status = 'active'
       AND p.schedule_mode = 'rotation'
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

  let pick: NextSession | null = null;
  if (!last?.session_template_id) {
    pick = sessions[0] ?? null;
  } else {
    const lastSession = sessions.find(
      (session) => session.id === last.session_template_id,
    );
    // Last completed was weekly (or missing) → start of rotation pool.
    const pool = lastSession
      ? sessions.filter(
          (session) => session.program_id === lastSession.program_id,
        )
      : sessions;
    const index = pool.findIndex(
      (session) => session.id === last.session_template_id,
    );
    pick =
      index === -1
        ? (pool[0] ?? null)
        : (pool[(index + 1) % pool.length] ?? null);
  }

  if (!pick) return null;
  const [withDuration] = await withEstimatedDuration([pick]);
  return withDuration ?? null;
}

export type HomeHeroCard =
  | {
      kind: "resume";
      state: ActiveSetState;
      sessionName: string;
      programName?: string | null;
    }
  | {
      kind: "scheduled";
      session: NextSession;
    }
  | {
      kind: "rotation";
      session: NextSession;
    };

export type ScheduleEntry = {
  id: string;
  session_template_id: string;
  planned_date: string;
  status: "planned" | "cancelled" | "completed";
  updated_at: number;
};

/** Resolve active sessions due on a local calendar date (weekly + ScheduleEntry). */
export async function resolveSessionsForDate(
  dateKey: string,
): Promise<NextSession[]> {
  const date = parseLocalDate(dateKey);
  if (!date) return [];
  const db = await getDb();
  const weekday = todayWeekdayIndex(date);
  const dayStart = startOfLocalDay(date);
  const dayEnd = endOfLocalDay(date);

  const entries = await db.getAllAsync<ScheduleEntry>(
    `SELECT * FROM schedule_entries WHERE planned_date = ?`,
    dateKey,
  );
  const cancelled = new Set(
    entries
      .filter((row) => row.status === "cancelled")
      .map((row) => row.session_template_id),
  );
  const plannedIds = entries
    .filter((row) => row.status === "planned")
    .map((row) => row.session_template_id);

  type Candidate = NextSession & { schedule_mode: string };
  const candidates = await db.getAllAsync<Candidate>(
    `SELECT s.*, p.name as program_name, p.schedule_mode,
       (SELECT COUNT(*) FROM workout_exercises we
        WHERE we.session_id = s.id AND we.section = 'main') AS exercise_count
     FROM session_templates s
     JOIN programs p ON p.id = s.program_id
     WHERE p.status = 'active'
       AND EXISTS (
         SELECT 1 FROM workout_exercises we WHERE we.session_id = s.id
       )
     ORDER BY p.sort_order ASC, s.sort_order ASC, s.name ASC`,
  );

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

  const byId = new Map(candidates.map((session) => [session.id, session]));
  const resolved: NextSession[] = [];
  const seen = new Set<string>();

  for (const session of candidates) {
    if (normalizeScheduleMode(session.schedule_mode) !== "weekly") continue;
    const days = parseWeekdays(session.schedule_weekdays);
    if (!days.includes(weekday as WeekdayIndex)) continue;
    if (cancelled.has(session.id)) continue;
    if (doneIds.has(session.id)) continue;
    resolved.push(session);
    seen.add(session.id);
  }

  for (const sessionId of plannedIds) {
    if (seen.has(sessionId) || doneIds.has(sessionId)) continue;
    const session = byId.get(sessionId);
    if (!session) continue;
    resolved.push(session);
    seen.add(sessionId);
  }

  return withEstimatedDuration(resolved);
}

/** Upsert a planned ScheduleEntry for a session on a local date; cancels prior planned moves. */
export async function rescheduleSessionToDate(
  sessionTemplateId: string,
  plannedDate: string,
) {
  if (!parseLocalDate(plannedDate)) {
    throw new Error("Invalid planned date");
  }
  const db = await getDb();
  const session = await getSession(sessionTemplateId);
  if (!session) throw new Error("Session not found");

  const now = Date.now();
  const existingPlanned = await db.getAllAsync<ScheduleEntry>(
    `SELECT * FROM schedule_entries
     WHERE session_template_id = ? AND status = 'planned'`,
    sessionTemplateId,
  );
  for (const row of existingPlanned) {
    if (row.planned_date === plannedDate) continue;
    await db.runAsync(
      `UPDATE schedule_entries
       SET status = 'cancelled', updated_at = ?, dirty = 1
       WHERE id = ?`,
      now,
      row.id,
    );
    await enqueueSync({
      entityType: "scheduleEntry",
      entityLocalId: row.id,
      operation: "upsert",
      payload: {
        sessionTemplateLocalId: row.session_template_id,
        plannedDate: row.planned_date,
        status: "cancelled",
      },
    });
  }

  const sameDay = await db.getFirstAsync<ScheduleEntry>(
    `SELECT * FROM schedule_entries
     WHERE session_template_id = ? AND planned_date = ?`,
    sessionTemplateId,
    plannedDate,
  );
  const id = sameDay?.id ?? createId("sched");
  await db.runAsync(
    `INSERT INTO schedule_entries
      (id, session_template_id, planned_date, status, updated_at, dirty)
     VALUES (?, ?, ?, 'planned', ?, 1)
     ON CONFLICT(id) DO UPDATE SET
       status = 'planned',
       updated_at = excluded.updated_at,
       dirty = 1`,
    id,
    sessionTemplateId,
    plannedDate,
    now,
  );
  await enqueueSync({
    entityType: "scheduleEntry",
    entityLocalId: id,
    operation: "upsert",
    payload: {
      sessionTemplateLocalId: sessionTemplateId,
      plannedDate,
      status: "planned",
    },
  });
  void resyncSessionReminders();
  return id;
}

export async function cancelScheduleEntryForDate(
  sessionTemplateId: string,
  plannedDate: string,
) {
  const db = await getDb();
  const row = await db.getFirstAsync<ScheduleEntry>(
    `SELECT * FROM schedule_entries
     WHERE session_template_id = ? AND planned_date = ?`,
    sessionTemplateId,
    plannedDate,
  );
  const now = Date.now();
  if (row) {
    await db.runAsync(
      `UPDATE schedule_entries
       SET status = 'cancelled', updated_at = ?, dirty = 1
       WHERE id = ?`,
      now,
      row.id,
    );
    await enqueueSync({
      entityType: "scheduleEntry",
      entityLocalId: row.id,
      operation: "upsert",
      payload: {
        sessionTemplateLocalId: row.session_template_id,
        plannedDate: row.planned_date,
        status: "cancelled",
      },
    });
  } else {
    // Suppress the weekday instance for this date only.
    const id = createId("sched");
    await db.runAsync(
      `INSERT INTO schedule_entries
        (id, session_template_id, planned_date, status, updated_at, dirty)
       VALUES (?, ?, ?, 'cancelled', ?, 1)`,
      id,
      sessionTemplateId,
      plannedDate,
      now,
    );
    await enqueueSync({
      entityType: "scheduleEntry",
      entityLocalId: id,
      operation: "upsert",
      payload: {
        sessionTemplateLocalId: sessionTemplateId,
        plannedDate,
        status: "cancelled",
      },
    });
  }
  void resyncSessionReminders();
}

export async function markScheduleEntriesCompletedForSession(
  sessionTemplateId: string,
  completedAt = Date.now(),
) {
  const dateKey = formatLocalDate(new Date(completedAt));
  const db = await getDb();
  const rows = await db.getAllAsync<ScheduleEntry>(
    `SELECT * FROM schedule_entries
     WHERE session_template_id = ?
       AND planned_date = ?
       AND status = 'planned'`,
    sessionTemplateId,
    dateKey,
  );
  const now = Date.now();
  for (const row of rows) {
    await db.runAsync(
      `UPDATE schedule_entries
       SET status = 'completed', updated_at = ?, dirty = 1
       WHERE id = ?`,
      now,
      row.id,
    );
    await enqueueSync({
      entityType: "scheduleEntry",
      entityLocalId: row.id,
      operation: "upsert",
      payload: {
        sessionTemplateLocalId: row.session_template_id,
        plannedDate: row.planned_date,
        status: "completed",
      },
    });
  }
}

/**
 * Home swipe stack: same-day resume → remaining today → rotation next.
 * Interrupted sessions from a previous day stay in Recent only.
 */
export async function listHomeHeroStack(): Promise<HomeHeroCard[]> {
  const cards: HomeHeroCard[] = [];
  const seenSessionIds = new Set<string>();

  const dayStart = startOfLocalDay();

  const active = await loadActiveSession<ActiveSetState>();
  if (
    active &&
    active.phase !== "done" &&
    typeof active.startedAt === "number" &&
    active.startedAt >= dayStart
  ) {
    const session = await getSession(active.sessionId);
    const program = active.programId
      ? await getProgram(active.programId)
      : session
        ? await getProgram(session.program_id)
        : null;
    cards.push({
      kind: "resume",
      state: active,
      sessionName: session?.name ?? t("home.hero.sessionInProgress"),
      programName: program?.name ?? null,
    });
    seenSessionIds.add(active.sessionId);
  }

  const scheduled = await resolveSessionsForDate(formatLocalDate());
  for (const session of scheduled) {
    if (seenSessionIds.has(session.id)) continue;
    cards.push({ kind: "scheduled", session });
    seenSessionIds.add(session.id);
  }

  const rotation = await getNextSession();
  if (rotation && !seenSessionIds.has(rotation.id)) {
    cards.push({ kind: "rotation", session: rotation });
  }

  return cards;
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

export async function listRecommendationsByIds(ids: string[]) {
  if (ids.length === 0) return [] as Recommendation[];
  const db = await getDb();
  const placeholders = ids.map(() => "?").join(", ");
  return db.getAllAsync<Recommendation>(
    `SELECT r.*, e.name as exercise_name
     FROM recommendations r
     JOIN exercises e ON e.id = r.exercise_id
     WHERE r.id IN (${placeholders})
     ORDER BY r.updated_at DESC`,
    ...ids,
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
    const existing = await db.getFirstAsync<Recommendation>(
      "SELECT field FROM recommendations WHERE id = ?",
      id,
    );
    const value =
      existing?.field === "loadKg"
        ? (normalizeLoadKg(proposedValue) ?? 0)
        : proposedValue;
    await db.runAsync(
      `UPDATE recommendations
       SET status = ?, proposed_value = ?, updated_at = ?, dirty = 1
       WHERE id = ?`,
      status,
      value,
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
  const value =
    row.field === "loadKg"
      ? normalizeLoadKg(row.proposed_value)
      : row.proposed_value;
  const now = Date.now();
  await db.runAsync(
    `UPDATE workout_exercises SET ${column} = ?, updated_at = ?, dirty = 1 WHERE id = ?`,
    value,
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
    payload: workoutExerciseSyncPayload(exercise),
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
  // Single statement: the saved session can never be observed half-written.
  await db.runAsync(
    "INSERT OR REPLACE INTO active_session (id, payload, updated_at) VALUES ('current', ?, ?)",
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
  MetricTrendKind,
  MetricTrendPoint,
  PersonalRecord,
  ProgressSnapshot,
  WeekDayActivity,
  WorkoutComparison,
  WorkoutComparisonSet,
} from "@/db/progress";

export {
  getProgressSnapshot,
  getWorkoutComparison,
  listWeeklyVolume,
  listTopExercisesForTrends,
  listExerciseLoadTrend,
  listExerciseMetricTrend,
  listPersonalRecords,
  listWeekActivity,
} from "@/db/progress";

export type ProgramSummary = Program & {
  session_count: number;
  exercise_count: number;
  /** Ordered session names for preview (e.g. Push, Pull, Legs). */
  session_names: string[];
  /** Union of scheduled weekdays across sessions (Mon=0 … Sun=6). */
  weekdays: number[];
  last_completed_at: number | null;
};

/** Read-only: all programs with rich summary stats. Active first, then archived. */
export async function listProgramSummaries(): Promise<ProgramSummary[]> {
  const db = await getDb();
  const programs = await db.getAllAsync<Program>(
    `SELECT * FROM programs
     ORDER BY CASE status WHEN 'active' THEN 0 ELSE 1 END,
       sort_order ASC, name ASC`,
  );
  if (programs.length === 0) return [];

  const sessions = await db.getAllAsync<{
    program_id: string;
    name: string;
    sort_order: number;
    schedule_weekdays: string | null;
    exercise_count: number;
  }>(
    `SELECT s.program_id, s.name, s.sort_order, s.schedule_weekdays,
       (SELECT COUNT(*) FROM workout_exercises we
        WHERE we.session_id = s.id AND we.section = 'main') AS exercise_count
     FROM session_templates s
     ORDER BY s.sort_order ASC, s.name ASC`,
  );

  const lasts = await db.getAllAsync<{
    program_id: string;
    last_completed_at: number;
  }>(
    `SELECT program_id, MAX(completed_at) AS last_completed_at
     FROM workout_logs
     WHERE status = 'completed' AND program_id IS NOT NULL
     GROUP BY program_id`,
  );
  const lastByProgram = new Map(
    lasts.map((row) => [row.program_id, row.last_completed_at]),
  );

  return programs.map((program) => {
    const mode = normalizeScheduleMode(program.schedule_mode);
    const programSessions = sessions.filter(
      (session) => session.program_id === program.id,
    );
    const weekdays =
      mode === "weekly"
        ? [
            ...new Set(
              programSessions.flatMap((session) =>
                parseWeekdays(session.schedule_weekdays),
              ),
            ),
          ].sort((a, b) => a - b)
        : [];
    return {
      ...program,
      schedule_mode: mode,
      session_count: programSessions.length,
      exercise_count: programSessions.reduce(
        (sum, session) => sum + Number(session.exercise_count ?? 0),
        0,
      ),
      session_names: programSessions.map((session) => session.name),
      weekdays,
      last_completed_at: lastByProgram.get(program.id) ?? null,
    };
  });
}

export type SessionSummary = SessionTemplate & {
  exercise_count: number;
  estimated_duration_sec: number;
};

/** Read-only: sessions of a program with their number of exercises. */
export async function listSessionSummaries(programId: string) {
  const db = await getDb();
  const sessions = await db.getAllAsync<
    SessionTemplate & { exercise_count: number }
  >(
    `SELECT s.*, (
       SELECT COUNT(*) FROM workout_exercises we
       WHERE we.session_id = s.id AND we.section = 'main'
     ) AS exercise_count
     FROM session_templates s
     WHERE s.program_id = ?
     ORDER BY s.sort_order ASC`,
    programId,
  );
  return withEstimatedDuration(sessions);
}
