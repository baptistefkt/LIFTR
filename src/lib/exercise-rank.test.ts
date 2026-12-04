import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  compareByAvailableEquipment,
  compareExercisesForBrowse,
  compareExercisesForSearch,
  matchesAvailableEquipment,
} from "./exercise-rank";

describe("matchesAvailableEquipment", () => {
  it("requires both equipment and a non-empty available list", () => {
    assert.equal(matchesAvailableEquipment("dumbbell", []), false);
    assert.equal(matchesAvailableEquipment(null, ["dumbbell"]), false);
    assert.equal(matchesAvailableEquipment("dumbbell", ["dumbbell"]), true);
    assert.equal(matchesAvailableEquipment("cable", ["dumbbell"]), false);
  });

  it("requires extras like bench in addition to primary equipment", () => {
    assert.equal(
      matchesAvailableEquipment("dumbbell", ["dumbbell"], ["bench"]),
      false,
    );
    assert.equal(
      matchesAvailableEquipment("dumbbell", ["dumbbell", "bench"], ["bench"]),
      true,
    );
    assert.equal(
      matchesAvailableEquipment("dumbbell", ["bench"], ["bench"]),
      false,
    );
  });
});

describe("compareByAvailableEquipment", () => {
  it("sorts matching equipment before non-matching", () => {
    const available = ["dumbbell", "bodyweight"];
    assert.ok(
      compareByAvailableEquipment(
        { equipment: "dumbbell" },
        { equipment: "cable" },
        available,
      ) < 0,
    );
    assert.ok(
      compareByAvailableEquipment(
        { equipment: "cable" },
        { equipment: "bodyweight" },
        available,
      ) > 0,
    );
    assert.equal(
      compareByAvailableEquipment(
        { equipment: "dumbbell" },
        { equipment: "bodyweight" },
        available,
      ),
      0,
    );
  });

  it("treats missing bench as a non-match even when primary equipment is available", () => {
    const available = ["dumbbell", "barbell"];
    assert.ok(
      compareByAvailableEquipment(
        { equipment: "dumbbell" },
        { equipment: "dumbbell", requiredEquipment: ["bench"] },
        available,
      ) < 0,
    );
  });

  it("is a no-op when available equipment is empty", () => {
    assert.equal(
      compareByAvailableEquipment(
        { equipment: "dumbbell" },
        { equipment: "cable" },
        [],
      ),
      0,
    );
  });
});

describe("compareExercisesForBrowse", () => {
  it("prefers equipment match, then library origin, then name", () => {
    const available = ["barbell"];
    const rows = [
      { name: "Cable Row", equipment: "cable", origin: "library" },
      { name: "Back Squat", equipment: "barbell", origin: "library" },
      { name: "My Squat", equipment: "barbell", origin: "custom" },
      { name: "Bench Press", equipment: "barbell", origin: "library" },
    ];
    const sorted = [...rows].sort((a, b) =>
      compareExercisesForBrowse(a, b, available),
    );
    assert.deepEqual(
      sorted.map((r) => r.name),
      ["Back Squat", "Bench Press", "My Squat", "Cable Row"],
    );
  });
});

describe("compareExercisesForSearch", () => {
  it("keeps relevance first and uses equipment as tie-break", () => {
    const available = ["dumbbell"];
    // Equal relevance names that both contain "press"
    const a = { name: "Dumbbell Press", equipment: "dumbbell" };
    const b = { name: "Machine Press", equipment: "machine" };
    assert.ok(compareExercisesForSearch(a, b, "press", available) < 0);
    assert.ok(compareExercisesForSearch(b, a, "press", available) > 0);
  });
});
