import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  decideFromCachedProfile,
  decideProgression,
  pickUpwardField,
  sessionsRequired,
  upwardDelta,
  type DecideProgressionInput,
} from "./decide";
import type { CachedAthleteProfile } from "../athlete-profile-store";

function baseUp(
  overrides: Partial<DecideProgressionInput> = {},
): DecideProgressionInput {
  return {
    strategy: "hypertrophy",
    level: "intermediate",
    hasLimitations: false,
    missingProfile: false,
    trackingMode: "reps",
    loadKg: 60,
    targetReps: 8,
    targetDurationSec: null,
    sets: 3,
    sessionsHit: 3,
    allHitTargets: true,
    avgDelta: 0,
    avgRestExtraSec: 0,
    feel: null,
    hadSkipWithReason: false,
    ...overrides,
  };
}

const emptyProfile = (): CachedAthleteProfile => ({
  level: null,
  primaryGoal: null,
  secondaryGoals: [],
  customGoal: null,
  availableWeekdays: [],
  sessionsPerWeek: null,
  availableEquipment: [],
  limitations: null,
  birthYear: null,
  weightKg: null,
  heightCm: null,
});

describe("sessionsRequired", () => {
  it("missing profile uses fixed threshold 3", () => {
    assert.equal(sessionsRequired(null, "general_fitness", false, true), 3);
    assert.equal(sessionsRequired("advanced", "strength", true, true), 3);
  });

  it("maps level bases and applies bumps", () => {
    assert.equal(sessionsRequired(null, "strength", false, false), 2);
    assert.equal(sessionsRequired("beginner", "strength", false, false), 2);
    assert.equal(sessionsRequired("intermediate", "strength", false, false), 3);
    assert.equal(sessionsRequired("advanced", "strength", false, false), 4);
    assert.equal(
      sessionsRequired("intermediate", "strength", true, false),
      4,
    );
    assert.equal(
      sessionsRequired("intermediate", "general_fitness", false, false),
      4,
    );
    assert.equal(
      sessionsRequired("intermediate", "fat_loss", true, false),
      5,
    );
  });
});

describe("pickUpwardField / strategy field choice", () => {
  it("strength prefers load then reps", () => {
    assert.deepEqual(
      pickUpwardField("strength", "reps", 100, 5, null, false, 3),
      { field: "loadKg", reason: "load_increase" },
    );
    assert.deepEqual(
      pickUpwardField("strength", "reps", null, 5, null, false, 3),
      { field: "targetReps", reason: "add_rep" },
    );
  });

  it("hypertrophy double-progression flips at 12 reps", () => {
    assert.deepEqual(
      pickUpwardField("hypertrophy", "reps", 60, 11, null, false, 3),
      { field: "targetReps", reason: "add_rep" },
    );
    assert.deepEqual(
      pickUpwardField("hypertrophy", "reps", 60, 12, null, false, 3),
      { field: "loadKg", reason: "double_progression_load" },
    );
  });

  it("endurance prefers reps/duration over load", () => {
    assert.deepEqual(
      pickUpwardField("endurance", "reps", 40, 15, null, false, 3),
      { field: "targetReps", reason: "add_rep" },
    );
    assert.equal(upwardDelta("endurance", "targetReps"), 2);
    assert.equal(upwardDelta("endurance", "targetDurationSec"), 10);
  });

  it("limitations block load increases but allow reps", () => {
    assert.deepEqual(
      pickUpwardField("strength", "reps", 100, 5, null, true, 3),
      { field: "targetReps", reason: "add_rep" },
    );
    assert.equal(
      pickUpwardField("strength", "reps", 100, null, null, true, 3),
      null,
    );
  });

  it("hypertrophy proposes add_set when load is blocked at rep cap", () => {
    assert.deepEqual(
      pickUpwardField("hypertrophy", "reps", 60, 12, null, true, 3),
      { field: "sets", reason: "add_set" },
    );
  });
});

describe("decideProgression", () => {
  it("strength increases load when ready", () => {
    const result = decideProgression(
      baseUp({ strategy: "strength", targetReps: 5, sessionsHit: 3 }),
    );
    assert.deepEqual(result, {
      field: "loadKg",
      current: 60,
      proposed: 62.5,
      reason: "load_increase",
    });
  });

  it("hypertrophy adds a rep below cap", () => {
    const result = decideProgression(
      baseUp({ strategy: "hypertrophy", targetReps: 10, sessionsHit: 3 }),
    );
    assert.deepEqual(result, {
      field: "targetReps",
      current: 10,
      proposed: 11,
      reason: "add_rep",
    });
  });

  it("hypertrophy flips to load at 12 reps", () => {
    const result = decideProgression(
      baseUp({ strategy: "hypertrophy", targetReps: 12, sessionsHit: 3 }),
    );
    assert.deepEqual(result, {
      field: "loadKg",
      current: 60,
      proposed: 62.5,
      reason: "double_progression_load",
    });
  });

  it("respects level threshold before suggesting up", () => {
    assert.equal(
      decideProgression(
        baseUp({
          strategy: "strength",
          level: "advanced",
          sessionsHit: 3,
        }),
      ),
      null,
    );
    assert.ok(
      decideProgression(
        baseUp({
          strategy: "strength",
          level: "advanced",
          sessionsHit: 4,
        }),
      ),
    );
  });

  it("limitations raise threshold and block load up", () => {
    assert.equal(
      decideProgression(
        baseUp({
          strategy: "strength",
          level: "intermediate",
          hasLimitations: true,
          sessionsHit: 3,
        }),
      ),
      null,
    );
    const withReps = decideProgression(
      baseUp({
        strategy: "strength",
        level: "intermediate",
        hasLimitations: true,
        sessionsHit: 4,
        targetReps: 5,
      }),
    );
    assert.deepEqual(withReps, {
      field: "targetReps",
      current: 5,
      proposed: 6,
      reason: "add_rep",
    });
  });

  it("still proposes load reduction with limitations", () => {
    const result = decideProgression(
      baseUp({
        allHitTargets: false,
        avgDelta: -1.5,
        hasLimitations: true,
        sessionsHit: 1,
      }),
    );
    assert.deepEqual(result, {
      field: "loadKg",
      current: 60,
      proposed: 57.5,
      reason: "load_reduction",
    });
  });

  it("empty / missing profile defaults to general_fitness cadence 3", () => {
    const fromNull = decideFromCachedProfile(null, {
      trackingMode: "reps",
      loadKg: 50,
      targetReps: 8,
      targetDurationSec: null,
      sets: 3,
      sessionsHit: 2,
      allHitTargets: true,
      avgDelta: 0,
      avgRestExtraSec: 0,
      feel: null,
      hadSkipWithReason: false,
    });
    assert.equal(fromNull, null);

    const ready = decideFromCachedProfile(null, {
      trackingMode: "reps",
      loadKg: 50,
      targetReps: 8,
      targetDurationSec: null,
      sets: 3,
      sessionsHit: 3,
      allHitTargets: true,
      avgDelta: 0,
      avgRestExtraSec: 0,
      feel: null,
      hadSkipWithReason: false,
    });
    // Double progression: reps < 12 → add_rep
    assert.deepEqual(ready, {
      field: "targetReps",
      current: 8,
      proposed: 9,
      reason: "add_rep",
    });

    const empty = decideFromCachedProfile(emptyProfile(), {
      trackingMode: "reps",
      loadKg: 50,
      targetReps: 8,
      targetDurationSec: null,
      sets: 3,
      sessionsHit: 2,
      allHitTargets: true,
      avgDelta: 0,
      avgRestExtraSec: 0,
      feel: null,
      hadSkipWithReason: false,
    });
    // empty profile exists → beginner base 2 + general_fitness +1 = 3; sessionsHit 2 → null
    assert.equal(empty, null);
  });

  it("duration endurance adds 10 seconds", () => {
    const result = decideProgression(
      baseUp({
        strategy: "endurance",
        trackingMode: "duration",
        loadKg: null,
        targetReps: null,
        targetDurationSec: 40,
        sessionsHit: 3,
      }),
    );
    assert.deepEqual(result, {
      field: "targetDurationSec",
      current: 40,
      proposed: 50,
      reason: "add_duration",
    });
  });

  it("duration miss proposes duration_reduction", () => {
    const result = decideProgression(
      baseUp({
        strategy: "hypertrophy",
        trackingMode: "duration",
        loadKg: null,
        targetReps: null,
        targetDurationSec: 40,
        sessionsHit: 1,
        allHitTargets: false,
        avgDelta: -5,
      }),
    );
    assert.deepEqual(result, {
      field: "targetDurationSec",
      current: 40,
      proposed: 35,
      reason: "duration_reduction",
    });
  });

  it("duration near-miss below step does not deload", () => {
    assert.equal(
      decideProgression(
        baseUp({
          strategy: "hypertrophy",
          trackingMode: "duration",
          loadKg: null,
          targetReps: null,
          targetDurationSec: 40,
          sessionsHit: 1,
          allHitTargets: false,
          avgDelta: -4,
        }),
      ),
      null,
    );
  });

  it("duration endurance deload uses 10s step and floors at 5s", () => {
    const result = decideProgression(
      baseUp({
        strategy: "endurance",
        trackingMode: "duration",
        loadKg: null,
        targetReps: null,
        targetDurationSec: 12,
        sessionsHit: 1,
        allHitTargets: false,
        avgDelta: -10,
      }),
    );
    assert.deepEqual(result, {
      field: "targetDurationSec",
      current: 12,
      proposed: 5,
      reason: "duration_reduction",
    });
  });

  it("Hard feel raises upward threshold", () => {
    assert.equal(
      decideProgression(
        baseUp({
          strategy: "strength",
          targetReps: 5,
          sessionsHit: 3,
          feel: "Hard",
        }),
      ),
      null,
    );
    assert.ok(
      decideProgression(
        baseUp({
          strategy: "strength",
          targetReps: 5,
          sessionsHit: 4,
          feel: "Hard",
        }),
      ),
    );
  });

  it("extra rest blocks upward but still allows deload", () => {
    assert.equal(
      decideProgression(
        baseUp({
          strategy: "strength",
          targetReps: 5,
          sessionsHit: 5,
          avgRestExtraSec: 60,
        }),
      ),
      null,
    );
    assert.deepEqual(
      decideProgression(
        baseUp({
          allHitTargets: false,
          avgDelta: -1.5,
          avgRestExtraSec: 90,
          sessionsHit: 1,
        }),
      ),
      {
        field: "loadKg",
        current: 60,
        proposed: 57.5,
        reason: "load_reduction",
      },
    );
  });

  it("proposes add_set at hypertrophy ceiling without load ups", () => {
    const result = decideProgression(
      baseUp({
        strategy: "hypertrophy",
        hasLimitations: true,
        targetReps: 12,
        sets: 3,
        sessionsHit: 4,
      }),
    );
    assert.deepEqual(result, {
      field: "sets",
      current: 3,
      proposed: 4,
      reason: "add_set",
    });
  });
});
