export type PrMetric = "load" | "reps" | "duration";

export type PriorBests = {
  maxLoadKg: number | null;
  maxReps: number | null;
  maxDurationSec: number | null;
};

export type SetResult = {
  trackingMode: "reps" | "duration";
  loadKg: number | null;
  reps: number | null;
  durationSec: number | null;
};

export type PrHit = {
  metric: PrMetric;
  value: number;
  previous: number;
};

/**
 * A set is a personal record when it strictly beats a previously logged best.
 * The first ever result for an exercise is a baseline, not a record.
 * Loaded sets compete on load; unloaded sets on reps; timed sets on duration.
 */
export function classifySetPr(
  result: SetResult,
  prior: PriorBests,
): PrHit | null {
  if (result.trackingMode === "duration") {
    const value = result.durationSec ?? 0;
    const previous = prior.maxDurationSec;
    if (value > 0 && previous != null && previous > 0 && value > previous) {
      return { metric: "duration", value, previous };
    }
    return null;
  }

  const reps = result.reps ?? 0;
  if (reps <= 0) return null;

  const load = result.loadKg ?? 0;
  if (load > 0) {
    const previous = prior.maxLoadKg;
    if (previous != null && previous > 0 && load > previous) {
      return { metric: "load", value: load, previous };
    }
    return null;
  }

  const previous = prior.maxReps;
  if (previous != null && previous > 0 && reps > previous) {
    return { metric: "reps", value: reps, previous };
  }
  return null;
}
