import {
  defaultPrescription,
  WARMUP_TO_MAIN_REST_SEC,
} from "@/lib/exercise-defaults";
import type { WarmupConfig } from "@/domain/warmup/config";

/** Average seconds per controlled strength rep. */
export const SEC_PER_REP = 3;

export type SessionDurationExercise = {
  tracking_mode: "reps" | "duration";
  sets: number;
  target_reps?: number | null;
  target_duration_sec?: number | null;
  rest_sec: number;
  section?: "warmup" | "main" | null;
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

function isWarmup(exercise: SessionDurationExercise): boolean {
  return exercise.section === "warmup";
}

/**
 * Estimated session length in seconds from prescriptions.
 * Rest is counted after every set except the last set of the session.
 * When the list crosses warmup → main, a fixed 30s transition is used
 * instead of the last warmup exercise's rest.
 */
export function estimateSessionDurationSec(
  exercises: readonly SessionDurationExercise[],
): number {
  if (exercises.length === 0) return 0;

  let total = 0;
  for (let i = 0; i < exercises.length; i += 1) {
    const exercise = exercises[i]!;
    const sets = Math.max(0, exercise.sets);
    if (sets === 0) continue;
    const rest = Math.max(0, exercise.rest_sec);
    total += workSecPerSet(exercise) * sets + rest * sets;
  }

  const last = exercises[exercises.length - 1];
  if (last && last.sets > 0) {
    total -= Math.max(0, last.rest_sec);
  }

  // Replace the last warmup rest (already counted as rest_sec, then possibly
  // subtracted if it was the session last) with the fixed transition when
  // a main block follows.
  const firstMainIndex = exercises.findIndex((ex) => !isWarmup(ex));
  if (firstMainIndex > 0) {
    const lastWarmup = exercises[firstMainIndex - 1]!;
    if (lastWarmup.sets > 0) {
      // The loop added rest_sec after every set of lastWarmup. For a 1-set
      // warmup move that is the last of the warmup block, that rest should
      // become WARMUP_TO_MAIN_REST_SEC instead.
      total -= Math.max(0, lastWarmup.rest_sec);
      total += WARMUP_TO_MAIN_REST_SEC;
    }
  }

  return Math.max(0, total);
}

/**
 * Session estimate from main prescriptions plus the configured warm-up length.
 * The generated move list is not stored, so the chosen minutes stand in for it.
 */
export function estimateConfiguredSessionDurationSec(
  mainExercises: readonly SessionDurationExercise[],
  warmup?: Pick<WarmupConfig, "enabled" | "durationMin"> | null,
): number {
  const main = estimateSessionDurationSec(
    mainExercises.map((exercise) => ({ ...exercise, section: "main" })),
  );
  if (!warmup?.enabled) return main;
  const handoff = mainExercises.length > 0 ? WARMUP_TO_MAIN_REST_SEC : 0;
  return main + warmup.durationMin * 60 + handoff;
}

/** Estimated duration of only the warmup block (work + inter-move rest + optional transition). */
export function estimateWarmupBlockDurationSec(
  exercises: readonly SessionDurationExercise[],
  options?: { includeTransitionToMain?: boolean },
): number {
  const warmup = exercises.filter(isWarmup);
  if (warmup.length === 0) return 0;
  let total = estimateSessionDurationSec(
    warmup.map((ex) => ({ ...ex, section: "warmup" as const })),
  );
  // estimateSessionDurationSec alone won't add the 30s transition without a
  // following main exercise — add it when requested.
  if (options?.includeTransitionToMain) {
    total += WARMUP_TO_MAIN_REST_SEC;
  }
  return total;
}
