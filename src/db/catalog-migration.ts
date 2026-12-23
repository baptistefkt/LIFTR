import { exerciseCatalogId, LIBRARY_EXERCISES } from "@/data/library";
import type { SyncEntityType } from "@/domain/sync/queue";

/** The slice of expo-sqlite the migration needs (lets tests use node:sqlite). */
export type MigrationDb = {
  getAllAsync<T>(sql: string, ...params: (string | number)[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, ...params: (string | number)[]): Promise<T | null>;
  runAsync(sql: string, ...params: (string | number)[]): Promise<unknown>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
};

export type QueueUpsert = (input: {
  entityType: SyncEntityType;
  entityLocalId: string;
  operation: "upsert";
  payload: Record<string, unknown>;
  updatedAt: number;
}) => Promise<void>;

export type CatalogExerciseRow = {
  id: string;
  name: string;
  origin: string;
};

export type CatalogIdMigration = {
  name: string;
  nextId: string;
  retireIds: string[];
};

/**
 * A row can reach the server a few ms after its local `updated_at` (the queue
 * stamps itself). Re-sending just past that keeps last-write-wins from calling
 * the new id stale, without reordering history that sorts by `updated_at`.
 */
const RESEND_SKEW_MS = 1000;

const CATALOG_BY_NAME = new Map(
  LIBRARY_EXERCISES.map((item) => [item.name.toLowerCase(), item]),
);

/**
 * Plan id remaps for stored catalog rows.
 * Duplicate names (old library uuid + old warmup id) collapse onto `ex_<slug>`.
 */
export function planCatalogIdMigration(
  rows: readonly CatalogExerciseRow[],
): CatalogIdMigration[] {
  const byName = new Map<string, CatalogExerciseRow[]>();
  for (const row of rows) {
    if (row.origin === "custom") continue;
    const key = row.name.toLowerCase();
    const list = byName.get(key) ?? [];
    list.push(row);
    byName.set(key, list);
  }

  const plans: CatalogIdMigration[] = [];
  for (const [key, group] of byName) {
    const catalog = CATALOG_BY_NAME.get(key);
    if (!catalog) continue;
    const nextId = exerciseCatalogId(catalog.name);
    const retireIds = group.map((row) => row.id).filter((id) => id !== nextId);
    if (retireIds.length === 0) continue;
    plans.push({ name: catalog.name, nextId, retireIds });
  }
  return plans;
}

/**
 * Move catalog rows and their history onto `ex_<slug>` ids, and queue every
 * rewritten record so the cloud copy points at the same exercise.
 */
export async function runCatalogIdMigration(
  db: MigrationDb,
  queueUpsert: QueueUpsert,
) {
  const existing = await db.getAllAsync<CatalogExerciseRow>(
    "SELECT id, name, origin FROM exercises WHERE origin != 'custom'",
  );
  const plans = planCatalogIdMigration(existing);
  if (plans.length === 0) return;
  const now = Date.now();

  await db.withTransactionAsync(async () => {
    for (const plan of plans) {
      const item = CATALOG_BY_NAME.get(plan.name.toLowerCase())!;
      // The target must exist before workout_exercises can point at it.
      await db.runAsync(
        `INSERT INTO exercises
          (id, name, description, muscle_groups, equipment, origin, tracking_mode, updated_at, dirty)
         VALUES (?, ?, NULL, ?, ?, 'library', ?, ?, 0)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           muscle_groups = excluded.muscle_groups,
           equipment = excluded.equipment,
           origin = excluded.origin,
           tracking_mode = excluded.tracking_mode,
           updated_at = excluded.updated_at`,
        plan.nextId,
        item.name,
        JSON.stringify(item.muscleGroups),
        item.equipment,
        item.trackingMode,
        now,
      );

      for (const previousId of plan.retireIds) {
        await repointWorkoutExercises(db, queueUpsert, previousId, plan.nextId);
        await repointSetLogs(db, queueUpsert, previousId, plan.nextId);
        await repointRecommendations(db, queueUpsert, previousId, plan.nextId);
        await repointFeedback(db, queueUpsert, previousId, plan.nextId);
        await db.runAsync("DELETE FROM exercises WHERE id = ?", previousId);
      }
    }
  });
}

async function repointWorkoutExercises(
  db: MigrationDb,
  queueUpsert: QueueUpsert,
  previousId: string,
  nextId: string,
) {
  const rows = await db.getAllAsync<{
    id: string;
    session_id: string;
    sort_order: number;
    tracking_mode: string;
    sets: number;
    target_reps: number | null;
    target_duration_sec: number | null;
    load_kg: number | null;
    rest_sec: number;
    section: string | null;
    updated_at: number;
  }>("SELECT * FROM workout_exercises WHERE exercise_id = ?", previousId);

  for (const row of rows) {
    const stamp = row.updated_at + RESEND_SKEW_MS;
    await db.runAsync(
      "UPDATE workout_exercises SET exercise_id = ?, updated_at = ?, dirty = 1 WHERE id = ?",
      nextId,
      stamp,
      row.id,
    );
    await queueUpsert({
      entityType: "workoutExercise",
      entityLocalId: row.id,
      operation: "upsert",
      updatedAt: stamp,
      payload: {
        sessionLocalId: row.session_id,
        exerciseLocalId: nextId,
        sortOrder: row.sort_order,
        trackingMode: row.tracking_mode,
        sets: row.sets,
        targetReps: row.target_reps,
        targetDurationSec: row.target_duration_sec,
        loadKg: row.load_kg,
        restSec: row.rest_sec,
        section: row.section === "warmup" ? "warmup" : "main",
      },
    });
  }
}

async function repointSetLogs(
  db: MigrationDb,
  queueUpsert: QueueUpsert,
  previousId: string,
  nextId: string,
) {
  const rows = await db.getAllAsync<{
    id: string;
    workout_log_id: string;
    workout_exercise_id: string;
    set_number: number;
    status: string;
    target_reps: number | null;
    actual_reps: number | null;
    reps_delta: number | null;
    target_duration_sec: number | null;
    actual_duration_sec: number | null;
    load_kg: number | null;
    rest_extra_sec: number | null;
    section: string | null;
    updated_at: number;
  }>("SELECT * FROM set_logs WHERE exercise_id = ?", previousId);

  for (const row of rows) {
    const stamp = row.updated_at + RESEND_SKEW_MS;
    await db.runAsync(
      "UPDATE set_logs SET exercise_id = ?, updated_at = ?, dirty = 1 WHERE id = ?",
      nextId,
      stamp,
      row.id,
    );
    await queueUpsert({
      entityType: "setLog",
      entityLocalId: row.id,
      operation: "upsert",
      updatedAt: stamp,
      payload: {
        workoutLogLocalId: row.workout_log_id,
        workoutExerciseLocalId: row.workout_exercise_id,
        exerciseLocalId: nextId,
        setNumber: row.set_number,
        status: row.status,
        targetReps: row.target_reps,
        actualReps: row.actual_reps,
        repsDelta: row.reps_delta,
        targetDurationSec: row.target_duration_sec,
        actualDurationSec: row.actual_duration_sec,
        loadKg: row.load_kg,
        restExtraSec: row.rest_extra_sec,
        section: row.section === "warmup" ? "warmup" : "main",
      },
    });
  }
}

async function repointRecommendations(
  db: MigrationDb,
  queueUpsert: QueueUpsert,
  previousId: string,
  nextId: string,
) {
  const rows = await db.getAllAsync<{
    id: string;
    workout_exercise_id: string | null;
    field: string;
    current_value: number;
    proposed_value: number;
    reason: string;
    status: string;
    rule_version: string;
    updated_at: number;
  }>("SELECT * FROM recommendations WHERE exercise_id = ?", previousId);

  for (const row of rows) {
    const stamp = row.updated_at + RESEND_SKEW_MS;
    await db.runAsync(
      "UPDATE recommendations SET exercise_id = ?, updated_at = ?, dirty = 1 WHERE id = ?",
      nextId,
      stamp,
      row.id,
    );
    await queueUpsert({
      entityType: "recommendation",
      entityLocalId: row.id,
      operation: "upsert",
      updatedAt: stamp,
      payload: {
        exerciseLocalId: nextId,
        workoutExerciseLocalId: row.workout_exercise_id,
        field: row.field,
        currentValue: row.current_value,
        proposedValue: row.proposed_value,
        reason: row.reason,
        status: row.status,
        ruleVersion: row.rule_version,
      },
    });
  }
}

async function repointFeedback(
  db: MigrationDb,
  queueUpsert: QueueUpsert,
  previousId: string,
  nextId: string,
) {
  const rows = await db.getAllAsync<{
    id: string;
    workout_log_id: string;
    feel: string | null;
    pain: number | null;
    comment: string | null;
    skip_reason: string | null;
    created_at: number;
  }>("SELECT * FROM session_feedback WHERE pain_exercise_id = ?", previousId);

  for (const row of rows) {
    await db.runAsync(
      "UPDATE session_feedback SET pain_exercise_id = ?, dirty = 1 WHERE id = ?",
      nextId,
      row.id,
    );
    await queueUpsert({
      entityType: "sessionFeedback",
      entityLocalId: row.id,
      operation: "upsert",
      // Feedback is compared on createdAt, which is unchanged.
      updatedAt: row.created_at,
      payload: {
        workoutLogLocalId: row.workout_log_id,
        feel: row.feel,
        pain: row.pain == null ? null : row.pain === 1,
        painExerciseLocalId: nextId,
        comment: row.comment,
        skipReason: row.skip_reason,
        createdAt: row.created_at,
      },
    });
  }
}
