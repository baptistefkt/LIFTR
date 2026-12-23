import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  WARMUP_EXERCISES,
  WARMUP_VARIANT_GROUPS,
  getWarmupExercise,
} from "./warmup-library";
import { exerciseCatalogId } from "./library";
import { WARMUP_TYPES } from "../domain/warmup/config";
import { librarySlug } from "../i18n/slug";
import { exercisesEn } from "../i18n/exercises-en";
import { exercisesFr } from "../i18n/exercises-fr";
import en from "../i18n/en";
import fr from "../i18n/fr";

describe("warmup library", () => {
  it("catalog entries are unique by name and id", () => {
    const names = WARMUP_EXERCISES.map((item) => item.name.toLowerCase());
    const ids = WARMUP_EXERCISES.map((item) => exerciseCatalogId(item.name));
    assert.equal(new Set(names).size, names.length);
    assert.equal(new Set(ids).size, ids.length);
  });

  it("every move has types, areas and a resolvable name", () => {
    for (const item of WARMUP_EXERCISES) {
      assert.ok(item.types.length > 0, item.name);
      assert.ok(item.areas.length > 0, item.name);
      assert.ok(getWarmupExercise(item.name));
      for (const type of item.types) {
        assert.ok((WARMUP_TYPES as readonly string[]).includes(type));
      }
    }
  });

  it("variant groups only name real moves", () => {
    for (const name of WARMUP_VARIANT_GROUPS.flat()) {
      assert.equal(getWarmupExercise(name)?.name, name, name);
    }
  });

  it("has about sixty moves", () => {
    assert.ok(WARMUP_EXERCISES.length >= 55);
  });

  it("has an en/fr name and how-to cue for every move", () => {
    for (const item of WARMUP_EXERCISES) {
      const slug = librarySlug(item.name);
      assert.ok(exercisesEn[slug as keyof typeof exercisesEn], `${item.name} en`);
      assert.ok(exercisesFr[slug as keyof typeof exercisesFr], `${item.name} fr`);
      assert.ok(
        en.warmupCues[slug as keyof typeof en.warmupCues],
        `${item.name} cue en`,
      );
      assert.ok(
        fr.warmupCues[slug as keyof typeof fr.warmupCues],
        `${item.name} cue fr`,
      );
    }
  });
});
