import { getDb } from "@/db/client";
import { getProgressSnapshot } from "@/db/progress";
import { enqueueSync } from "@/domain/sync/queue";
import {
  badgeById,
  computeXp,
  evaluateBadges,
  levelFromXp,
  masteryTier,
  type AchievementStats,
  type LevelProgress,
  type MasteryTier,
} from "@/domain/gamification/achievements";
import {
  classifySetPr,
  type PriorBests,
} from "@/domain/gamification/pr";

export type ExerciseMastery = {
  exerciseId: string;
  exerciseName: string;
  origin: string | null;
  sessions: number;
  prs: number;
  tier: MasteryTier;
};

export type GamificationSummary = {
  stats: AchievementStats;
  xp: number;
  level: LevelProgress;
  unlocked: { id: string; unlockedAt: number }[];
  mastery: ExerciseMastery[];
};

type HistoryRow = {
  exercise_id: string;
  exercise_name: string;
  origin: string | null;
  tracking_mode: "reps" | "duration" | null;
  log_id: string;
  load_kg: number | null;
  actual_reps: number | null;
  target_reps: number | null;
  actual_duration_sec: number | null;
};

/**
 * One chronological pass over completed work. Per exercise and session the
 * best result is compared with everything logged before it (same rule as the
 * live PR toast and the session recap), so counts always agree.
 */
async function scanHistory() {
  const db = await getDb();
  const rows = await db.getAllAsync<HistoryRow>(
    `SELECT s.exercise_id,
            e.name as exercise_name,
            e.origin as origin,
            COALESCE(we.tracking_mode, e.tracking_mode) as tracking_mode,
            l.id as log_id,
            s.load_kg, s.actual_reps, s.target_reps, s.actual_duration_sec
     FROM set_logs s
     JOIN workout_logs l ON l.id = s.workout_log_id
     JOIN exercises e ON e.id = s.exercise_id
     LEFT JOIN workout_exercises we ON we.id = s.workout_exercise_id
     WHERE s.status = 'completed'
       AND COALESCE(s.section, 'main') != 'warmup'
       AND l.status = 'completed'
     ORDER BY s.exercise_id, l.started_at, l.id`,
  );

  let completedSets = 0;
  let totalVolumeKg = 0;
  let totalPrs = 0;
  const mastery: ExerciseMastery[] = [];

  let index = 0;
  while (index < rows.length) {
    const first = rows[index]!;
    let sessions = 0;
    let prs = 0;
    const prior: PriorBests = {
      maxLoadKg: null,
      maxReps: null,
      maxDurationSec: null,
    };

    while (index < rows.length && rows[index]!.exercise_id === first.exercise_id) {
      const logId = rows[index]!.log_id;
      let bestLoad = 0;
      let bestReps = 0;
      let bestDuration = 0;
      const mode = rows[index]!.tracking_mode ?? "reps";
      while (
        index < rows.length &&
        rows[index]!.exercise_id === first.exercise_id &&
        rows[index]!.log_id === logId
      ) {
        const row = rows[index]!;
        completedSets += 1;
        const load = row.load_kg ?? 0;
        const reps = row.actual_reps ?? 0;
        if (load > 0) {
          totalVolumeKg += load * (row.actual_reps ?? row.target_reps ?? 0);
        }
        bestLoad = Math.max(bestLoad, load);
        bestReps = Math.max(bestReps, reps);
        bestDuration = Math.max(bestDuration, row.actual_duration_sec ?? 0);
        index += 1;
      }

      sessions += 1;
      const hit = classifySetPr(
        {
          trackingMode: mode,
          loadKg: bestLoad || null,
          reps: bestReps || null,
          durationSec: bestDuration || null,
        },
        prior,
      );
      if (hit) prs += 1;
      prior.maxLoadKg = Math.max(prior.maxLoadKg ?? 0, bestLoad) || null;
      prior.maxReps = Math.max(prior.maxReps ?? 0, bestReps) || null;
      prior.maxDurationSec =
        Math.max(prior.maxDurationSec ?? 0, bestDuration) || null;
    }

    totalPrs += prs;
    mastery.push({
      exerciseId: first.exercise_id,
      exerciseName: first.exercise_name,
      origin: first.origin,
      sessions,
      prs,
      tier: masteryTier(sessions, prs),
    });
  }

  return { completedSets, totalVolumeKg, totalPrs, mastery };
}

async function loadStats(): Promise<{
  stats: AchievementStats;
  mastery: ExerciseMastery[];
}> {
  const db = await getDb();
  const [history, sessions, warmup, snapshot] = await Promise.all([
    scanHistory(),
    db.getFirstAsync<{ count: number }>(
      "SELECT COUNT(*) as count FROM workout_logs WHERE status = 'completed'",
    ),
    db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM (
         SELECT s.workout_log_id
         FROM set_logs s
         JOIN workout_logs l ON l.id = s.workout_log_id
         WHERE s.section = 'warmup' AND l.status = 'completed'
         GROUP BY s.workout_log_id
         HAVING SUM(CASE WHEN s.status = 'completed' THEN 1 ELSE 0 END) > 0
            AND SUM(CASE WHEN s.status = 'skipped' THEN 1 ELSE 0 END) = 0
       )`,
    ),
    getProgressSnapshot(),
  ]);
  return {
    stats: {
      completedSessions: sessions?.count ?? 0,
      completedSets: history.completedSets,
      totalVolumeKg: Math.round(history.totalVolumeKg),
      totalPrs: history.totalPrs,
      streakWeeks: snapshot.streakWeeks,
      warmupSessions: warmup?.count ?? 0,
    },
    mastery: history.mastery,
  };
}

export async function listUnlockedAchievements() {
  const db = await getDb();
  const rows = await db.getAllAsync<{ id: string; unlocked_at: number }>(
    "SELECT id, unlocked_at FROM achievements ORDER BY unlocked_at DESC",
  );
  return rows.map((row) => ({ id: row.id, unlockedAt: row.unlocked_at }));
}

/**
 * Re-evaluates badges against current history and persists new unlocks.
 * Idempotent: safe to run after every session and on app screens.
 * Returns the badge ids unlocked by this call.
 */
async function unlockFromStats(stats: AchievementStats): Promise<string[]> {
  const unlocked = await listUnlockedAchievements();
  const earned = evaluateBadges(stats, new Set(unlocked.map((u) => u.id)));
  if (earned.length === 0) return [];

  const db = await getDb();
  const now = Date.now();
  for (const badge of earned) {
    await db.runAsync(
      `INSERT OR IGNORE INTO achievements (id, unlocked_at, updated_at, dirty)
       VALUES (?, ?, ?, 1)`,
      badge.id,
      now,
      now,
    );
    await enqueueSync({
      entityType: "achievement",
      entityLocalId: badge.id,
      operation: "upsert",
      payload: { unlockedAt: now },
    });
  }
  return earned.map((badge) => badge.id);
}

async function summaryFromStats(
  stats: AchievementStats,
  mastery: ExerciseMastery[],
): Promise<GamificationSummary> {
  const unlocked = (await listUnlockedAchievements()).filter((u) =>
    badgeById(u.id),
  );
  const xp = computeXp(stats);
  return {
    stats,
    xp,
    level: levelFromXp(xp),
    unlocked,
    mastery: mastery
      .filter((m) => m.tier !== "none")
      .sort((a, b) => b.sessions + b.prs * 3 - (a.sessions + a.prs * 3)),
  };
}

export async function evaluateAndUnlockAchievements(): Promise<string[]> {
  const { stats } = await loadStats();
  return unlockFromStats(stats);
}

export async function getGamificationSummary(): Promise<GamificationSummary> {
  const { stats, mastery } = await loadStats();
  return summaryFromStats(stats, mastery);
}

/** One history scan: unlock any newly earned badges, then return the summary. */
export async function refreshGamificationSummary(): Promise<GamificationSummary> {
  const { stats, mastery } = await loadStats();
  await unlockFromStats(stats);
  return summaryFromStats(stats, mastery);
}
