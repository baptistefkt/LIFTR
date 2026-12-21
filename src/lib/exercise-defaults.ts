import {
  WARMUP_REST_SEC,
  WARMUP_TO_MAIN_REST_SEC,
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

