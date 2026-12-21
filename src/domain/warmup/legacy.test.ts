import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LEGACY_WARMUP_PRESET_NAMES } from "../../data/warmup-library";
import { configFromLegacyWarmup } from "./legacy";

function rowsFrom(names: readonly string[]) {
  return names.map((exercise_name) => ({
    exercise_name,
    tracking_mode: "duration" as const,
    sets: 1,
    target_duration_sec: 30,
    rest_sec: 5,
  }));
}

describe("legacy warm-up conversion", () => {
  it("infers the same settings when run twice", () => {
    const rows = rowsFrom(LEGACY_WARMUP_PRESET_NAMES.upper);
    const first = configFromLegacyWarmup(rows);
    const second = configFromLegacyWarmup(rows);
    assert.deepEqual(first, second);
    assert.equal(first.enabled, true);
    assert.equal(first.type, "upper");
    assert.ok(first.durationMin >= 3 && first.durationMin <= 10);
  });

  it("reads band and rope from the old moves", () => {
    const config = configFromLegacyWarmup(
      rowsFrom(["Band Pull-Aparts", "Jump Rope", "Arm Circles"]),
    );
    assert.equal(config.type, "full");
    assert.equal(config.band, true);
    assert.equal(config.rope, true);
  });
});
