import { getDb } from "@/db/client";
import { createId } from "@/lib/id";
import { enqueueSync } from "@/domain/sync/queue";
import { getCachedAthleteProfile } from "@/domain/athlete-profile-store";
import {
  RULE_VERSION,
  decideFromCachedProfile,
  type SessionFeel,
} from "@/domain/progression/decide";

export { RULE_VERSION };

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

function parseFeel(value: string | null | undefined): SessionFeel | null {
  if (value === "Easy" || value === "Solid" || value === "Hard") return value;
  return null;
}

/**
 * Rules-first Progression Engine (rules-v4).
 * Creates pending recommendations; never auto-applies.
 * Uses locally cached athlete profile for goal/level/limitation strategies.
 */
export async function runProgressionEngine(workoutLogId: string) {
  const db = await getDb();
  const profile = await getCachedAthleteProfile();

  const feedback = await db.getFirstAsync<{
    pain: number | null;
    pain_exercise_id: string | null;
    feel: string | null;
    skip_reason: string | null;
  }>(
    `SELECT pain, pain_exercise_id, feel, skip_reason
     FROM session_feedback WHERE workout_log_id = ?`,
    workoutLogId,
  );

  const sets = await db.getAllAsync<SetRow & { section?: string | null }>(
    `SELECT * FROM set_logs
     WHERE workout_log_id = ?
       AND COALESCE(section, 'main') != 'warmup'`,
    workoutLogId,
  );

  const byExercise = new Map<string, SetRow[]>();
  for (const set of sets) {
    const list = byExercise.get(set.exercise_id) ?? [];
    list.push(set);
    byExercise.set(set.exercise_id, list);
  }

  const feel = parseFeel(feedback?.feel);
  const skipReason =
    typeof feedback?.skip_reason === "string" &&
    feedback.skip_reason.trim().length > 0
      ? feedback.skip_reason.trim()
      : null;

  const created: string[] = [];

  for (const [exerciseId, exerciseSets] of byExercise) {
    if (feedback?.pain && feedback.pain_exercise_id === exerciseId) {
      continue;
    }

    const we = await db.getFirstAsync<WorkoutExerciseRow & { section?: string }>(
      "SELECT * FROM workout_exercises WHERE id = ?",
      exerciseSets[0]?.workout_exercise_id,
    );
    if (!we || we.section === "warmup") continue;

    const completed = exerciseSets.filter((s) => s.status === "completed");
    const skipped = exerciseSets.filter((s) => s.status === "skipped");
    if (completed.length === 0) continue;

    // Only sessions trained at the *current* prescription count. Otherwise a
    // freshly accepted load bump would immediately trigger another one.
    const history = await db.getAllAsync<{ c: number }>(
      `SELECT COUNT(DISTINCT workout_log_id) as c
       FROM set_logs
       WHERE exercise_id = ? AND status = 'completed'
         AND COALESCE(section, 'main') != 'warmup'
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
      we.tracking_mode === "duration"
        ? completed.reduce((sum, s) => {
            const actual = s.actual_duration_sec ?? s.target_duration_sec ?? 0;
            const target = s.target_duration_sec ?? 0;
            return sum + (actual - target);
          }, 0) / Math.max(completed.length, 1)
        : completed.reduce((sum, s) => sum + (s.reps_delta ?? 0), 0) /
          Math.max(completed.length, 1);

    const avgRestExtraSec =
      completed.reduce((sum, s) => sum + (s.rest_extra_sec ?? 0), 0) /
      Math.max(completed.length, 1);

    const hadSkipWithReason = skipped.length > 0 && skipReason != null;

    const decision = decideFromCachedProfile(profile, {
      trackingMode: we.tracking_mode,
      loadKg: we.load_kg,
      targetReps: we.target_reps,
      targetDurationSec: we.target_duration_sec,
      sets: we.sets,
      sessionsHit,
      allHitTargets,
      avgDelta,
      avgRestExtraSec,
      feel,
      hadSkipWithReason,
    });

    if (!decision) continue;

    const { field, current, proposed, reason } = decision;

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
