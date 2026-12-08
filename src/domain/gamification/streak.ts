export type WeeklyStreakInput = {
  /** Completed-session counts for finished weeks, oldest first. */
  pastWeeks: number[];
  /** Sessions completed so far in the current (unfinished) week. */
  currentWeek: number;
  /** Planned sessions per week. */
  goal: number;
};

export type WeeklyStreak = {
  weeks: number;
  /** One protected "off week" is banked and will be used on the next miss. */
  freezeBanked: boolean;
  currentWeekHit: boolean;
};

/** Hit weeks needed to earn one streak freeze. */
export const WEEKS_PER_FREEZE = 4;

/**
 * Weekly streak: a week counts when sessions reach the goal. The current week
 * never breaks the streak while it is still open. After every
 * `WEEKS_PER_FREEZE` consecutive hit weeks one freeze is banked (max 1); a
 * missed week that still had at least one session spends it instead of
 * resetting. A week with no training always resets.
 */
export function computeWeeklyStreak(input: WeeklyStreakInput): WeeklyStreak {
  const goal = Math.max(1, input.goal);
  let weeks = 0;
  let hitRun = 0;
  let freeze = false;

  for (const count of input.pastWeeks) {
    if (count >= goal) {
      weeks += 1;
      hitRun += 1;
      if (hitRun % WEEKS_PER_FREEZE === 0) freeze = true;
    } else if (count >= 1 && freeze) {
      freeze = false;
    } else {
      weeks = 0;
      hitRun = 0;
      freeze = false;
    }
  }

  const currentWeekHit = input.currentWeek >= goal;
  if (currentWeekHit) weeks += 1;

  return { weeks, freezeBanked: freeze, currentWeekHit };
}

const DAY_MS = 86_400_000;

/** True when the user has history but hasn't trained for a while. */
export function isComeback(
  lastSessionAt: number | null,
  now: number,
  thresholdDays = 10,
): boolean {
  if (lastSessionAt == null) return false;
  return now - lastSessionAt >= thresholdDays * DAY_MS;
}
