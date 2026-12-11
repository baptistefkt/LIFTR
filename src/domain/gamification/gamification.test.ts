import assert from "node:assert/strict";
import { test } from "node:test";
import {
  computeXp,
  evaluateBadges,
  levelFromXp,
  masteryTier,
  xpForLevel,
} from "./achievements";
import { classifySetPr } from "./pr";
import { computeWeeklyStreak, isComeback } from "./streak";

const none = { maxLoadKg: null, maxReps: null, maxDurationSec: null };

test("first ever result is a baseline, not a PR", () => {
  assert.equal(
    classifySetPr(
      { trackingMode: "reps", loadKg: 60, reps: 5, durationSec: null },
      none,
    ),
    null,
  );
});

test("heavier load beats previous best", () => {
  const hit = classifySetPr(
    { trackingMode: "reps", loadKg: 62.5, reps: 5, durationSec: null },
    { ...none, maxLoadKg: 60 },
  );
  assert.deepEqual(hit, { metric: "load", value: 62.5, previous: 60 });
});

test("equal load is not a PR", () => {
  assert.equal(
    classifySetPr(
      { trackingMode: "reps", loadKg: 60, reps: 8, durationSec: null },
      { ...none, maxLoadKg: 60, maxReps: 5 },
    ),
    null,
  );
});

test("unloaded sets compete on reps", () => {
  const hit = classifySetPr(
    { trackingMode: "reps", loadKg: null, reps: 12, durationSec: null },
    { ...none, maxReps: 10 },
  );
  assert.equal(hit?.metric, "reps");
});

test("timed sets compete on duration", () => {
  const hit = classifySetPr(
    { trackingMode: "duration", loadKg: null, reps: null, durationSec: 50 },
    { ...none, maxDurationSec: 45 },
  );
  assert.equal(hit?.metric, "duration");
});

test("streak counts consecutive hit weeks and the open week stays safe", () => {
  const streak = computeWeeklyStreak({
    pastWeeks: [3, 3, 3],
    currentWeek: 0,
    goal: 3,
  });
  assert.equal(streak.weeks, 3);
  assert.equal(streak.currentWeekHit, false);
});

test("current week hit adds to the streak", () => {
  const streak = computeWeeklyStreak({
    pastWeeks: [3, 3],
    currentWeek: 3,
    goal: 3,
  });
  assert.equal(streak.weeks, 3);
});

test("a zero week resets the streak", () => {
  const streak = computeWeeklyStreak({
    pastWeeks: [3, 3, 0, 3],
    currentWeek: 0,
    goal: 3,
  });
  assert.equal(streak.weeks, 1);
});

test("a freeze protects a partial week after four hit weeks", () => {
  const streak = computeWeeklyStreak({
    pastWeeks: [3, 3, 3, 3, 1, 3],
    currentWeek: 0,
    goal: 3,
  });
  assert.equal(streak.weeks, 5);
  assert.equal(streak.freezeBanked, false);
});

test("a partial week without a freeze resets", () => {
  const streak = computeWeeklyStreak({
    pastWeeks: [3, 3, 1],
    currentWeek: 0,
    goal: 3,
  });
  assert.equal(streak.weeks, 0);
});

test("comeback after a long gap", () => {
  const now = Date.now();
  assert.equal(isComeback(now - 12 * 86_400_000, now), true);
  assert.equal(isComeback(now - 2 * 86_400_000, now), false);
  assert.equal(isComeback(null, now), false);
});

const emptyStats = {
  completedSessions: 0,
  completedSets: 0,
  totalVolumeKg: 0,
  totalPrs: 0,
  streakWeeks: 0,
  warmupSessions: 0,
};

test("badges unlock once thresholds are met and never twice", () => {
  const stats = { ...emptyStats, completedSessions: 10, totalPrs: 1 };
  const first = evaluateBadges(stats, new Set()).map((b) => b.id);
  assert.deepEqual(first.sort(), ["records_1", "sessions_1", "sessions_10"]);
  const again = evaluateBadges(stats, new Set(first));
  assert.equal(again.length, 0);
});

test("xp rewards completed work and levels grow", () => {
  const xp = computeXp({
    ...emptyStats,
    completedSets: 20,
    completedSessions: 2,
    totalPrs: 1,
  });
  assert.equal(xp, 20 * 3 + 2 * 100 + 75);
  assert.equal(levelFromXp(0).level, 1);
  assert.equal(levelFromXp(xpForLevel(4)).level, 4);
  assert.equal(levelFromXp(xpForLevel(4) - 1).level, 3);
});

test("mastery tiers", () => {
  assert.equal(masteryTier(2, 0), "none");
  assert.equal(masteryTier(8, 0), "bronze");
  assert.equal(masteryTier(20, 4), "silver");
  assert.equal(masteryTier(60, 10), "gold");
});

test("warm-up badges unlock from fully warmed-up sessions", () => {
  const stats = { ...emptyStats, warmupSessions: 5 };
  const ids = evaluateBadges(stats, new Set()).map((b) => b.id);
  assert.deepEqual(ids.sort(), ["warmup_1", "warmup_5"]);
});
