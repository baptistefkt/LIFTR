import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  LOAD_EDIT_STEP_KG,
  PROGRESSION_LOAD_STEP_KG,
  normalizeLoadKg,
  roundLoad,
} from "./load";

describe("load policy constants", () => {
  it("keeps edit granular and progression at 2.5 kg", () => {
    assert.equal(LOAD_EDIT_STEP_KG, 0.5);
    assert.equal(PROGRESSION_LOAD_STEP_KG, 2.5);
  });
});

describe("roundLoad", () => {
  it("rounds to the 0.5 kg edit step", () => {
    assert.equal(roundLoad(60), 60);
    assert.equal(roundLoad(60.2), 60);
    assert.equal(roundLoad(60.3), 60.5);
    assert.equal(roundLoad(62.5), 62.5);
  });
});

describe("normalizeLoadKg", () => {
  it("stores null for empty or non-positive loads", () => {
    assert.equal(normalizeLoadKg(null), null);
    assert.equal(normalizeLoadKg(undefined), null);
    assert.equal(normalizeLoadKg(0), null);
    assert.equal(normalizeLoadKg(-1), null);
  });

  it("rounds positive loads to the edit step", () => {
    assert.equal(normalizeLoadKg(20.2), 20);
    assert.equal(normalizeLoadKg(20.3), 20.5);
  });
});
