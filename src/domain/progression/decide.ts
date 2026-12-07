import type { TrainingGoal, TrainingLevel } from "@/domain/athlete-profile";
import type { CachedAthleteProfile } from "@/domain/athlete-profile-store";
import {
  PROGRESSION_LOAD_STEP_KG,
  roundLoad,
} from "@/domain/load";

export { roundLoad } from "@/domain/load";

export const RULE_VERSION = "rules-v3";

/** Floor for duration-target reductions. */
export const MIN_DURATION_TARGET_SEC = 5;

function hasLimitationsText(limitations: string | null | undefined): boolean {
  return typeof limitations === "string" && limitations.trim().length > 0;
}

export const PROGRESSION_REASON_CODES = [
  "load_increase",
  "add_rep",
  "add_duration",
  "load_reduction",
  "duration_reduction",
  "double_progression_load",
] as const;

export type ProgressionReasonCode = (typeof PROGRESSION_REASON_CODES)[number];

export type ProgressionStrategy = TrainingGoal;

export type ProgressionField = "loadKg" | "targetReps" | "targetDurationSec";

export type DecideProgressionInput = {
  strategy: ProgressionStrategy;
  level: TrainingLevel | null;
  hasLimitations: boolean;
  /** No local cache — match v1 cadence (3 sessions) with general_fitness fields. */
  missingProfile: boolean;
  trackingMode: "reps" | "duration";
  loadKg: number | null;
  targetReps: number | null;
  targetDurationSec: number | null;
  sessionsHit: number;
  allHitTargets: boolean;
  avgDelta: number;
};

export type DecideProgressionResult = {
  field: ProgressionField;
  current: number;
  proposed: number;
  reason: ProgressionReasonCode;
};

const HYPERTROPHY_REP_CAP = 12;

export function resolveStrategy(
  profile: CachedAthleteProfile | null,
): ProgressionStrategy {
  if (!profile) return "general_fitness";
  if (profile.primaryGoal) return profile.primaryGoal;
  // Custom goal / missing primary → same as general_fitness
  return "general_fitness";
}

export function resolveHasLimitations(
  profile: CachedAthleteProfile | null,
): boolean {
  if (!profile) return false;
  return hasLimitationsText(profile.limitations);
}

/**
 * Sessions at the current prescription before an upward suggestion.
 * Missing profile → fixed 3 (v1 feel). Otherwise level base + limitation/goal bumps.
 */
export function sessionsRequired(
  level: TrainingLevel | null,
  strategy: ProgressionStrategy,
  hasLimitations: boolean,
  missingProfile: boolean,
): number {
  if (missingProfile) return 3;

  let base = 2; // unset / beginner
  if (level === "intermediate") base = 3;
  else if (level === "advanced") base = 4;

  if (hasLimitations) base += 1;
  if (strategy === "fat_loss" || strategy === "general_fitness") base += 1;
  return base;
}

function hasUsableLoad(loadKg: number | null): boolean {
  return loadKg != null && loadKg > 0;
}

export function durationIncrement(strategy: ProgressionStrategy): number {
  if (strategy === "endurance") return 10;
  return 5;
}

function repsIncrement(strategy: ProgressionStrategy): number {
  if (strategy === "endurance") return 2;
  return 1;
}

/**
 * Double-progression / specificity field choice for upward moves.
 * Returns null if nothing safe to propose (e.g. limitations block load and no reps/duration).
 */
export function pickUpwardField(
  strategy: ProgressionStrategy,
  trackingMode: "reps" | "duration",
  loadKg: number | null,
  targetReps: number | null,
  targetDurationSec: number | null,
  hasLimitations: boolean,
): { field: ProgressionField; reason: ProgressionReasonCode } | null {
  const allowLoadUp = !hasLimitations;

  if (trackingMode === "duration") {
    if (targetDurationSec == null) return null;
    return { field: "targetDurationSec", reason: "add_duration" };
  }

  // Reps mode
  switch (strategy) {
    case "strength": {
      if (allowLoadUp && hasUsableLoad(loadKg)) {
        return { field: "loadKg", reason: "load_increase" };
      }
      if (targetReps != null) {
        return { field: "targetReps", reason: "add_rep" };
      }
      return null;
    }
    case "endurance": {
      if (targetReps != null) {
        return { field: "targetReps", reason: "add_rep" };
      }
      if (targetDurationSec != null) {
        return { field: "targetDurationSec", reason: "add_duration" };
      }
      if (allowLoadUp && hasUsableLoad(loadKg)) {
        return { field: "loadKg", reason: "load_increase" };
      }
      return null;
    }
    case "hypertrophy":
    case "fat_loss":
    case "general_fitness":
    default: {
      // Double progression: add reps until cap, then load
      if (targetReps != null && targetReps < HYPERTROPHY_REP_CAP) {
        return { field: "targetReps", reason: "add_rep" };
      }
      if (allowLoadUp && hasUsableLoad(loadKg)) {
        return {
          field: "loadKg",
          reason:
            targetReps != null && targetReps >= HYPERTROPHY_REP_CAP
              ? "double_progression_load"
              : "load_increase",
        };
      }
      if (targetReps != null) {
        return { field: "targetReps", reason: "add_rep" };
      }
      return null;
    }
  }
}

export function upwardDelta(
  strategy: ProgressionStrategy,
  field: ProgressionField,
): number {
  if (field === "loadKg") return PROGRESSION_LOAD_STEP_KG;
  if (field === "targetReps") return repsIncrement(strategy);
  return durationIncrement(strategy);
}

export function decideProgression(
  input: DecideProgressionInput,
): DecideProgressionResult | null {
  const {
    strategy,
    level,
    hasLimitations,
    missingProfile,
    trackingMode,
    loadKg,
    targetReps,
    targetDurationSec,
    sessionsHit,
    allHitTargets,
    avgDelta,
  } = input;

  const needed = sessionsRequired(
    level,
    strategy,
    hasLimitations,
    missingProfile,
  );

  if (allHitTargets && sessionsHit >= needed && avgDelta >= 0) {
    const picked = pickUpwardField(
      strategy,
      trackingMode,
      loadKg,
      targetReps,
      targetDurationSec,
      hasLimitations,
    );
    if (!picked) return null;

    const { field, reason } = picked;
    const delta = upwardDelta(strategy, field);
    if (field === "loadKg") {
      const current = loadKg!;
      return {
        field,
        current,
        proposed: roundLoad(current + delta),
        reason,
      };
    }
    if (field === "targetReps") {
      const current = targetReps!;
      return {
        field,
        current,
        proposed: current + delta,
        reason,
      };
    }
    const current = targetDurationSec!;
    return {
      field,
      current,
      proposed: current + delta,
      reason,
    };
  }

  // Downward: limitations never block reductions
  if (trackingMode === "reps") {
    if (avgDelta <= -1 && hasUsableLoad(loadKg)) {
      const current = loadKg!;
      return {
        field: "loadKg",
        current,
        proposed: Math.max(0, roundLoad(current - PROGRESSION_LOAD_STEP_KG)),
        reason: "load_reduction",
      };
    }
    return null;
  }

  // Duration mode: miss by at least one progression step → shorten the hold.
  const durationStep = durationIncrement(strategy);
  if (
    avgDelta <= -durationStep &&
    targetDurationSec != null &&
    targetDurationSec > MIN_DURATION_TARGET_SEC
  ) {
    const current = targetDurationSec;
    return {
      field: "targetDurationSec",
      current,
      proposed: Math.max(MIN_DURATION_TARGET_SEC, current - durationStep),
      reason: "duration_reduction",
    };
  }

  return null;
}

export function decideFromCachedProfile(
  profile: CachedAthleteProfile | null,
  rest: Omit<
    DecideProgressionInput,
    "strategy" | "level" | "hasLimitations" | "missingProfile"
  >,
): DecideProgressionResult | null {
  const missingProfile = profile == null;
  return decideProgression({
    ...rest,
    strategy: resolveStrategy(profile),
    level: profile?.level ?? null,
    hasLimitations: resolveHasLimitations(profile),
    missingProfile,
  });
}
