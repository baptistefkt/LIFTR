import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  WARMUP_EXERCISES,
  getWarmupExercise,
  warmupVariantKey,
} from "../../data/warmup-library";
import { WARMUP_TYPES } from "./config";
import {
  REQUIRED_AREAS,
  generateWarmup,
  seededRandom,
  warmupBlockDurationSec,
} from "./engine";

const DURATIONS = [3, 4, 5, 6, 7, 8, 9, 10];
const GEAR = [
  { band: false, rope: false },
  { band: true, rope: false },
  { band: false, rope: true },
  { band: true, rope: true },
];

describe("generateWarmup", () => {
  it("covers required areas, fits time, and respects equipment", () => {
    let seed = 1;
    for (const type of WARMUP_TYPES) {
      for (const durationMin of DURATIONS) {
        for (const gear of GEAR) {
          const moves = generateWarmup({
            type,
            durationMin,
            ...gear,
            random: seededRandom(seed++),
          });
          assert.ok(moves.length > 0, `${type} ${durationMin}`);
          const covered = new Set(
            moves.flatMap((move) => getWarmupExercise(move.name)?.areas ?? []),
          );
          for (const area of REQUIRED_AREAS[type]) {
            assert.ok(
              covered.has(area),
              `${type} ${durationMin} missing ${area}`,
            );
          }
          const total = warmupBlockDurationSec(moves);
          assert.ok(
            Math.abs(total - durationMin * 60) <= 10,
            `${type} ${durationMin} total ${total}`,
          );
          for (const move of moves) {
            const item = getWarmupExercise(move.name);
            assert.ok(item, move.name);
            assert.ok(item.types.includes(type));
            if (item.equipment === "band") assert.equal(gear.band, true);
            if (item.equipment === "rope") assert.equal(gear.rope, true);
            assert.equal(move.restSec, 5);
            assert.ok(move.targetDurationSec >= 20 && move.targetDurationSec <= 60);
          }
          if (gear.band) {
            assert.ok(
              moves.some((move) => getWarmupExercise(move.name)?.equipment === "band"),
              `${type} band missing`,
            );
          }
          if (gear.rope) {
            assert.ok(
              moves.some((move) => getWarmupExercise(move.name)?.equipment === "rope"),
              `${type} rope missing`,
            );
          }
          const phases = moves.map(
            (move) => getWarmupExercise(move.name)?.phase,
          );
          const rank = { pulse: 0, mobility: 1, activation: 2 } as const;
          for (let i = 1; i < phases.length; i += 1) {
            assert.ok(
              rank[phases[i]!] >= rank[phases[i - 1]!],
              "phases out of order",
            );
          }
        }
      }
    }
  });

  it("opens with a pulse move, ends strong, and never repeats a variant", () => {
    for (let seed = 1; seed <= 2000; seed += 1) {
      const type = WARMUP_TYPES[seed % WARMUP_TYPES.length]!;
      const durationMin = DURATIONS[seed % DURATIONS.length]!;
      const gear = GEAR[Math.floor(seed / 40) % GEAR.length]!;
      const moves = generateWarmup({
        type,
        durationMin,
        ...gear,
        random: seededRandom(seed),
      });
      const label = `${type} ${durationMin} seed ${seed}`;
      const phases = moves.map((move) => getWarmupExercise(move.name)!.phase);
      assert.equal(phases[0], "pulse", label);
      // The mobility type is mobility work by design.
      if (type !== "mobility") {
        assert.equal(phases.at(-1), "activation", label);
      }
      const keys = new Set(moves.map((move) => warmupVariantKey(move.name)));
      assert.equal(keys.size, moves.length, label);
    }
  });

  it("keeps consecutive 10-minute warm-ups from sharing more than half", () => {
    let seed = 100;
    for (const type of WARMUP_TYPES) {
      const first = generateWarmup({
        type,
        durationMin: 10,
        band: false,
        rope: false,
        random: seededRandom(seed++),
      });
      const second = generateWarmup({
        type,
        durationMin: 10,
        band: false,
        rope: false,
        recentNames: first.map((move) => move.name),
        random: seededRandom(seed++),
      });
      const overlap = second.filter((move) =>
        first.some((prev) => prev.name === move.name),
      ).length;
      assert.ok(
        overlap <= Math.ceil(second.length / 2),
        `${type} overlap ${overlap} of ${second.length}`,
      );
    }
  });

  it("catalog has enough free moves for each type", () => {
    for (const type of WARMUP_TYPES) {
      const free = WARMUP_EXERCISES.filter(
        (move) =>
          move.types.includes(type) &&
          (move.equipment === "bodyweight" || move.equipment === "mat"),
      );
      assert.ok(free.length >= 24, `${type} only ${free.length}`);
      assert.ok(
        WARMUP_EXERCISES.some(
          (move) => move.types.includes(type) && move.equipment === "band",
        ),
        `${type} has no band move`,
      );
    }
  });
});
