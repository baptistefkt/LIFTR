import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  WARMUP_EXERCISES,
  WARMUP_PRESETS,
  estimateWarmupPresetDurationSec,
  getWarmupExercise,
  getWarmupPreset,
} from "./warmup-library";

describe("warmup library", () => {
  it("every preset step resolves to a catalog exercise", () => {
    for (const preset of WARMUP_PRESETS) {
      for (const step of preset.steps) {
        assert.ok(getWarmupExercise(step.name));
      }
    }
  });

  it("presets only use bodyweight or mat equipment", () => {
    for (const preset of WARMUP_PRESETS) {
      for (const step of preset.steps) {
        const item = getWarmupExercise(step.name)!;
        assert.ok(["bodyweight", "mat"].includes(item.equipment));
      }
    }
  });

  it("upper/lower last ~5–6 min and full is longer (~6–7 min)", () => {
    const upper = estimateWarmupPresetDurationSec(getWarmupPreset("upper")!);
    const lower = estimateWarmupPresetDurationSec(getWarmupPreset("lower")!);
    const full = estimateWarmupPresetDurationSec(getWarmupPreset("full")!);

    assert.ok(upper >= 5 * 60 && upper <= 6 * 60);
    assert.ok(lower >= 5 * 60 && lower <= 6 * 60);
    assert.ok(full >= 6 * 60 && full <= 7 * 60);
    assert.ok(full > upper);
    assert.ok(full > lower);
  });

  it("catalog entries are unique by name", () => {
    const names = WARMUP_EXERCISES.map((item) => item.name.toLowerCase());
    assert.equal(new Set(names).size, names.length);
  });
});
