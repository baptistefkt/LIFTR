import { getDb } from "@/db/client";
import { createId } from "@/lib/id";
import { enqueueSync } from "@/domain/sync/queue";

export const RULE_VERSION = "rules-v1";

type SetRow = {
  exercise_id: string;
  workout_exercise_id: string;
  status: string;
  target_reps: number | null;
  actual_reps: number | null;
  reps_delta: number | null;
  target_duration_sec: number | null;
  actual_duration_sec: number | null;
  load_kg: number | null;
  rest_extra_sec: number | null;
};

type WorkoutExerciseRow = {
  id: string;
  exercise_id: string;
  tracking_mode: "reps" | "duration";
  sets: number;
  target_reps: number | null;
  target_duration_sec: number | null;
  load_kg: number | null;
};

/**
 * Rules-first Progression Engine.
 * Creates pending recommendations; never auto-applies.
 */
export async function runProgressionEngine(workoutLogId: string) {
  const db = await getDb();

  const feedback = await db.getFirstAsync<{
    pain: number | null;
    pain_exercise_id: string | null;
  }>("SELECT pain, pain_exercise_id FROM session_feedback WHERE workout_log_id = ?", workoutLogId);

  const sets = await db.getAllAsync<SetRow>(
    "SELECT * FROM set_logs WHERE workout_log_id = ?",
    workoutLogId,
  );

  const byExercise = new Map<string, SetRow[]>();
  for (const set of sets) {
    const list = byExercise.get(set.exercise_id) ?? [];
    list.push(set);
    byExercise.set(set.exercise_id, list);
  }

  const created: string[] = [];

  for (const [exerciseId, exerciseSets] of byExercise) {
    if (feedback?.pain && feedback.pain_exercise_id === exerciseId) {
      continue;
    }

    const we = await db.getFirstAsync<WorkoutExerciseRow>(
      "SELECT * FROM workout_exercises WHERE id = ?",
      exerciseSets[0]?.workout_exercise_id,
    );
    if (!we) continue;

    const completed = exerciseSets.filter((s) => s.status === "completed");
    if (completed.length === 0) continue;

    // Only sessions trained at the *current* prescription count. Otherwise a
    // freshly accepted load bump would immediately trigger another one.
    const history = await db.getAllAsync<{ c: number }>(
      `SELECT COUNT(DISTINCT workout_log_id) as c
       FROM set_logs
       WHERE exercise_id = ? AND status = 'completed'
         AND COALESCE(load_kg, 0) = ?
         AND COALESCE(target_reps, 0) = ?
         AND COALESCE(target_duration_sec, 0) = ?`,
      exerciseId,
      we.load_kg ?? 0,
      we.target_reps ?? 0,
      we.target_duration_sec ?? 0,
    );
    const sessionsHit = history[0]?.c ?? 0;

    const allHitTargets = completed.every((s) => {
      if (we.tracking_mode === "reps") {
        const actual = s.actual_reps ?? s.target_reps ?? 0;
        const target = s.target_reps ?? 0;
        return actual >= target;
      }
      const actual = s.actual_duration_sec ?? s.target_duration_sec ?? 0;
      const target = s.target_duration_sec ?? 0;
      return actual >= target;
    });

    const avgDelta =
      completed.reduce((sum, s) => sum + (s.reps_delta ?? 0), 0) /
      Math.max(completed.length, 1);

    let field: "loadKg" | "targetReps" | "targetDurationSec" | null = null;
    let current = 0;
    let proposed = 0;
    let reason = "";

    if (allHitTargets && sessionsHit >= 3 && avgDelta >= 0) {
      if (we.tracking_mode === "reps" && we.load_kg != null && we.load_kg > 0) {
        field = "loadKg";
        current = we.load_kg;
        proposed = roundLoad(we.load_kg + 2.5);
        reason = "Hit targets on recent sessions — gradual load increase.";
      } else if (we.tracking_mode === "reps" && we.target_reps != null) {
        field = "targetReps";
        current = we.target_reps;
        proposed = we.target_reps + 1;
        reason = "Hit rep targets consistently — add one rep.";
      } else if (
        we.tracking_mode === "duration" &&
        we.target_duration_sec != null
      ) {
        field = "targetDurationSec";
        current = we.target_duration_sec;
        proposed = we.target_duration_sec + 5;
        reason = "Exceeded duration targets repeatedly — add 5 seconds.";
      }
    } else if (avgDelta <= -1) {
      if (we.tracking_mode === "reps" && we.load_kg != null && we.load_kg > 0) {
        field = "loadKg";
        current = we.load_kg;
        proposed = Math.max(0, roundLoad(we.load_kg - 2.5));
        reason = "Missed reps — consider a slight load reduction.";
      }
    }

    if (!field) continue;

    const existing = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM recommendations
       WHERE exercise_id = ? AND status = 'pending' AND field = ?`,
      exerciseId,
      field,
    );
    if (existing) continue;

    const id = createId("rec");
    const now = Date.now();
    await db.runAsync(
      `INSERT INTO recommendations
        (id, exercise_id, workout_exercise_id, field, current_value, proposed_value,
         reason, status, rule_version, updated_at, dirty)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, 1)`,
      id,
      exerciseId,
      we.id,
      field,
      current,
      proposed,
      reason,
      RULE_VERSION,
      now,
    );

    await enqueueSync({
      entityType: "recommendation",
      entityLocalId: id,
      operation: "upsert",
      payload: {
        exerciseLocalId: exerciseId,
        workoutExerciseLocalId: we.id,
        field,
        currentValue: current,
        proposedValue: proposed,
        reason,
        status: "pending",
        ruleVersion: RULE_VERSION,
      },
    });

    created.push(id);
  }

  return created;
}

function roundLoad(value: number) {
  return Math.round(value * 2) / 2;
}
