import {
  countPendingRecommendations,
  getProgressSnapshot,
  listHomeHeroStack,
  listRecentWorkoutLogs,
  listWeekActivity,
  loadActiveSession,
  type HomeHeroCard,
  type ProgressSnapshot,
  type WeekDayActivity,
} from "@/db/repositories";
import type { ActiveSetState } from "@/domain/session/runtime";

const RECENT_COUNT = 3;

export type HomeLaunchData = {
  hero: HomeHeroCard[];
  pendingCount: number;
  recent: Awaited<ReturnType<typeof listRecentWorkoutLogs>>;
  resumable: ActiveSetState | null;
  week: WeekDayActivity[];
  snapshot: ProgressSnapshot;
};

let cache: HomeLaunchData | null = null;
let inflight: Promise<HomeLaunchData> | null = null;

export async function loadHomeLaunchData(): Promise<HomeLaunchData> {
  const [hero, pendingCount, recent, active, week, snapshot] = await Promise.all([
    listHomeHeroStack(),
    countPendingRecommendations(),
    listRecentWorkoutLogs(RECENT_COUNT),
    loadActiveSession<ActiveSetState>(),
    listWeekActivity(),
    getProgressSnapshot(),
  ]);

  const data: HomeLaunchData = {
    hero,
    pendingCount,
    recent,
    resumable: active && active.phase !== "done" ? active : null,
    week,
    snapshot,
  };
  cache = data;
  return data;
}

/** Warm the home screen while splash is still covering the app. */
export function prefetchHomeLaunchData(): Promise<HomeLaunchData> {
  if (inflight) return inflight;
  if (cache) return Promise.resolve(cache);
  inflight = loadHomeLaunchData().finally(() => {
    inflight = null;
  });
  return inflight;
}

export function peekHomeLaunchData(): HomeLaunchData | null {
  return cache;
}
