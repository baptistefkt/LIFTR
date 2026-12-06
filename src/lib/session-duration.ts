import { defaultPrescription } from "@/lib/exercise-defaults";

/** Average seconds per controlled strength rep. */
export const SEC_PER_REP = 3;

export type SessionDurationExercise = {
  tracking_mode: "reps" | "duration";
  sets: number;
  target_reps?: number | null;
  target_duration_sec?: number | null;
  rest_sec: number;
};

function workSecPerSet(exercise: SessionDurationExercise): number {
  const defaults = defaultPrescription(exercise.tracking_mode);
  if (exercise.tracking_mode === "duration") {
    return Math.max(
      0,
      exercise.target_duration_sec ?? defaults.targetDurationSec ?? 30,
    );
  }
  const reps = Math.max(0, exercise.target_reps ?? defaults.targetReps ?? 8);
  return reps * SEC_PER_REP;
}

/**
 * Estimated session length in seconds from prescriptions.
 * Rest is counted after every set except the last set of the session.
 */
export function estimateSessionDurationSec(
  exercises: readonly SessionDurationExercise[],
): number {
  if (exercises.length === 0) return 0;

  let total = 0;
  for (const exercise of exercises) {
    const sets = Math.max(0, exercise.sets);
    if (sets === 0) continue;
    const rest = Math.max(0, exercise.rest_sec);
    total += workSecPerSet(exercise) * sets + rest * sets;
  }

  const last = exercises[exercises.length - 1];
  if (last && last.sets > 0) {
    total -= Math.max(0, last.rest_sec);
  }

  return Math.max(0, total);
}
