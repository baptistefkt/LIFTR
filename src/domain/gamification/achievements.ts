/**
 * Pure achievement rules: badges, XP, levels and per-exercise mastery.
 * Everything here derives from `AchievementStats`; nothing reads storage.
 * XP only counts completed work (never skipped sets), so it can't be farmed.
 */

export type AchievementStats = {
  completedSessions: number;
  completedSets: number;
  totalVolumeKg: number;
  totalPrs: number;
  /** Best weekly streak currently active (see `computeWeeklyStreak`). */
  streakWeeks: number;
  /** Completed sessions whose warm-up was done in full (nothing skipped). */
  warmupSessions: number;
};

export type BadgeGroup = "sessions" | "volume" | "records" | "streak" | "warmup";

export type BadgeDefinition = {
  id: string;
  group: BadgeGroup;
  threshold: number;
  value: (stats: AchievementStats) => number;
};

const groupValue: Record<BadgeGroup, (s: AchievementStats) => number> = {
  sessions: (s) => s.completedSessions,
  volume: (s) => s.totalVolumeKg,
  records: (s) => s.totalPrs,
  streak: (s) => s.streakWeeks,
  warmup: (s) => s.warmupSessions,
};

const THRESHOLDS: Record<BadgeGroup, number[]> = {
  sessions: [1, 10, 25, 50, 100, 250],
  volume: [1_000, 10_000, 50_000, 100_000, 500_000],
  records: [1, 5, 15, 30, 75],
  streak: [2, 4, 8, 12, 26],
  warmup: [1, 5, 15, 30, 75],
};

export const BADGES: BadgeDefinition[] = (
  Object.keys(THRESHOLDS) as BadgeGroup[]
).flatMap((group) =>
  THRESHOLDS[group].map((threshold) => ({
    id: `${group}_${threshold}`,
    group,
    threshold,
    value: groupValue[group],
  })),
);

export function badgeById(id: string): BadgeDefinition | undefined {
  return BADGES.find((badge) => badge.id === id);
}

/** Badges earned by `stats` that aren't already unlocked. */
export function evaluateBadges(
  stats: AchievementStats,
  unlockedIds: ReadonlySet<string>,
): BadgeDefinition[] {
  return BADGES.filter(
    (badge) =>
      !unlockedIds.has(badge.id) && badge.value(stats) >= badge.threshold,
  );
}

// --- XP and levels ---------------------------------------------------------

// Showing up outweighs volume: a typical session is ~145 XP (+75 per record),
// so ~12 sessions (a month at 3/week) reaches level 5.
export const XP_PER_SET = 3;
export const XP_PER_SESSION = 100;
export const XP_PER_PR = 75;

export function computeXp(stats: AchievementStats): number {
  return (
    stats.completedSets * XP_PER_SET +
    stats.completedSessions * XP_PER_SESSION +
    stats.totalPrs * XP_PER_PR
  );
}

/** Total XP required to reach `level` (level 1 starts at 0). */
export function xpForLevel(level: number): number {
  const n = Math.max(1, Math.floor(level));
  return 100 * n * (n - 1);
}

export type LevelProgress = {
  level: number;
  xp: number;
  levelStartXp: number;
  nextLevelXp: number;
  /** 0..1 progress toward the next level. */
  fraction: number;
};

export function levelFromXp(xp: number): LevelProgress {
  const safe = Math.max(0, Math.floor(xp));
  let level = 1;
  while (xpForLevel(level + 1) <= safe) level += 1;
  const levelStartXp = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);
  return {
    level,
    xp: safe,
    levelStartXp,
    nextLevelXp,
    fraction: (safe - levelStartXp) / (nextLevelXp - levelStartXp),
  };
}

// --- Exercise mastery ------------------------------------------------------

export type MasteryTier = "none" | "bronze" | "silver" | "gold";

const MASTERY_STEPS: { tier: Exclude<MasteryTier, "none">; score: number }[] = [
  { tier: "bronze", score: 8 },
  { tier: "silver", score: 30 },
  { tier: "gold", score: 80 },
];

/** Mastery rewards showing up and progressing: sessions + 3 per record. */
export function masteryScore(sessions: number, prs: number): number {
  return sessions + prs * 3;
}

export function masteryTier(sessions: number, prs: number): MasteryTier {
  const score = masteryScore(sessions, prs);
  let tier: MasteryTier = "none";
  for (const step of MASTERY_STEPS) {
    if (score >= step.score) tier = step.tier;
  }
  return tier;
}
