import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  LIBRARY_EXERCISES,
  exerciseCatalogId,
  exerciseTags,
  getLibraryExercise,
  normalizeCatalogExerciseId,
} from "./library";
import { WARMUP_EXERCISES } from "./warmup-library";
import { WARMUP_MOVES } from "./warmup-moves";
import { EXERCISE_TAGS, matchesExerciseTag } from "./exercise-tags";
import { librarySlug } from "../i18n/slug";

const OVERLAP_NAMES = ["Glute Bridge", "Dead Bug", "Bicycle Crunch"];

describe("unified catalog", () => {
  it("names and slug ids are unique", () => {
    const names = LIBRARY_EXERCISES.map((item) => item.name.toLowerCase());
    const ids = LIBRARY_EXERCISES.map((item) => exerciseCatalogId(item.name));
    const slugs = LIBRARY_EXERCISES.map((item) => librarySlug(item.name));
    assert.equal(new Set(names).size, names.length);
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(new Set(slugs).size, slugs.length);
  });

  it("collapses the three overlapping names onto one identity", () => {
    for (const name of OVERLAP_NAMES) {
      const matches = LIBRARY_EXERCISES.filter(
        (item) => item.name.toLowerCase() === name.toLowerCase(),
      );
      assert.equal(matches.length, 1, name);
      assert.ok(matches[0]?.warmupProfile, `${name} keeps warmup metadata`);
    }
    assert.equal(getLibraryExercise("Glute Bridge")?.trackingMode, "reps");
    assert.equal(getLibraryExercise("Dead Bug")?.trackingMode, "duration");
    assert.equal(getLibraryExercise("Bicycle Crunch")?.trackingMode, "reps");
  });

  it("includes every former warm-up move", () => {
    assert.equal(WARMUP_EXERCISES.length, WARMUP_MOVES.length);
    for (const move of WARMUP_MOVES) {
      const catalog = getLibraryExercise(move.name);
      assert.ok(catalog, move.name);
      assert.equal(catalog?.warmupProfile?.phase, move.phase);
      assert.equal(catalog?.warmupProfile?.equipment, move.equipment);
    }
  });

  it("maps mat/rope/band warm-up gear to bodyweight in the picker", () => {
    assert.equal(getLibraryExercise("Jump Rope")?.equipment, "bodyweight");
    assert.equal(getLibraryExercise("Band Face Pull")?.equipment, "bodyweight");
    assert.equal(getLibraryExercise("Cat-Cow")?.equipment, "bodyweight");
    assert.equal(getLibraryExercise("Jump Rope")?.warmupProfile?.equipment, "rope");
  });

  it("every catalog move has at least one known tag", () => {
    for (const item of LIBRARY_EXERCISES) {
      assert.ok(item.tags.length > 0, item.name);
      for (const tag of item.tags) {
        assert.ok((EXERCISE_TAGS as readonly string[]).includes(tag), tag);
      }
    }
  });

  it("tags strength, cardio, mobility and core as expected", () => {
    assert.deepEqual(exerciseTags("Barbell Back Squat"), ["strength"]);
    assert.deepEqual(exerciseTags("Plank"), ["strength", "core"]);
    assert.deepEqual(exerciseTags("Jumping Jacks"), ["cardio"]);
    assert.ok(exerciseTags("Cat-Cow").includes("mobility"));
    assert.ok(exerciseTags("Dead Bug").includes("core"));
    assert.ok(exerciseTags("Side Plank").includes("core"));
    assert.deepEqual(exerciseTags("My Custom Move", "custom"), ["strength"]);
  });

  it("does not tag a move from the warm-ups it suits", () => {
    assert.deepEqual(exerciseTags("Jump Rope"), ["cardio"]);
    assert.deepEqual(exerciseTags("Cat-Cow"), ["mobility"]);
    assert.deepEqual(exerciseTags("Glute Bridge"), ["strength"]);
  });

  it("upgrades pre-merge warm-up ids from the cloud", () => {
    assert.equal(
      normalizeCatalogExerciseId("ex_warmup_cat_cow"),
      exerciseCatalogId("Cat-Cow"),
    );
    assert.equal(normalizeCatalogExerciseId("ex_cat_cow"), "ex_cat_cow");
  });

  it("tag filter keeps matching moves and passes when unset", () => {
    const jumping = exerciseTags("Jumping Jacks");
    assert.equal(matchesExerciseTag(jumping, null), true);
    assert.equal(matchesExerciseTag(jumping, "cardio"), true);
    assert.equal(matchesExerciseTag(jumping, "strength"), false);
  });
});
