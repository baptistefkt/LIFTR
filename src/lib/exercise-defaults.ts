import {
  WARMUP_REST_SEC,
  WARMUP_TO_MAIN_REST_SEC,
  getWarmupExercise,
} from "@/data/warmup-library";

export { WARMUP_REST_SEC, WARMUP_TO_MAIN_REST_SEC };

/** Default prescription for a freshly added exercise. */
export function defaultPrescription(mode: "reps" | "duration") {
  return {
    sets: 3,
    targetReps: mode === "reps" ? 8 : undefined,
    targetDurationSec: mode === "duration" ? 30 : undefined,
    restSec: mode === "reps" ? 90 : 45,
  };
}

/** Fallback when adding a warmup exercise without a catalog match. */
export function defaultWarmupPrescription() {
  return {
    sets: 1 as const,
    targetDurationSec: 30,
    restSec: WARMUP_REST_SEC,
  };
}

/** Prescription for a catalog warmup exercise (by canonical EN name). */
export function warmupPrescriptionFor(name: string) {
  const item = getWarmupExercise(name);
  const fallback = defaultWarmupPrescription();
  return {
    sets: 1 as const,
    targetDurationSec: item?.defaultDurationSec ?? fallback.targetDurationSec,
    restSec: item?.restSec ?? fallback.restSec,
  };
}
