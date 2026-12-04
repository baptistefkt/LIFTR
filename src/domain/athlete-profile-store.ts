import { getDb } from "@/db/client";
import type { TrainingGoal, TrainingLevel } from "@/domain/athlete-profile";
import {
  normalizeAvailableEquipment,
  type AvailableEquipment,
} from "@/domain/equipment";

const ATHLETE_PROFILE_KEY = "athlete_profile";

/** Local snapshot of Convex athlete profile for offline progression / library rank. */
export type CachedAthleteProfile = {
  level: TrainingLevel | null;
  primaryGoal: TrainingGoal | null;
  secondaryGoals: TrainingGoal[];
  customGoal: string | null;
  availableWeekdays: number[];
  sessionsPerWeek: number | null;
  availableEquipment: AvailableEquipment[];
  limitations: string | null;
  birthYear: number | null;
  weightKg: number | null;
  heightCm: number | null;
};

export function toCachedAthleteProfile(profile: {
  level: TrainingLevel | null;
  primaryGoal: TrainingGoal | null;
  secondaryGoals: TrainingGoal[];
  customGoal: string | null;
  availableWeekdays: number[];
  sessionsPerWeek: number | null;
  availableEquipment?: readonly string[] | null;
  limitations: string | null;
  birthYear: number | null;
  weightKg: number | null;
  heightCm: number | null;
}): CachedAthleteProfile {
  return {
    level: profile.level,
    primaryGoal: profile.primaryGoal,
    secondaryGoals: [...profile.secondaryGoals],
    customGoal: profile.customGoal,
    availableWeekdays: [...profile.availableWeekdays],
    sessionsPerWeek: profile.sessionsPerWeek,
    availableEquipment: normalizeAvailableEquipment(profile.availableEquipment),
    limitations: profile.limitations,
    birthYear: profile.birthYear,
    weightKg: profile.weightKg,
    heightCm: profile.heightCm,
  };
}

export async function getCachedAthleteProfile(): Promise<CachedAthleteProfile | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM meta WHERE key = ?",
    ATHLETE_PROFILE_KEY,
  );
  if (!row?.value) return null;
  try {
    const parsed = JSON.parse(row.value) as CachedAthleteProfile;
    if (!parsed || typeof parsed !== "object") return null;
    return {
      level: parsed.level ?? null,
      primaryGoal: parsed.primaryGoal ?? null,
      secondaryGoals: Array.isArray(parsed.secondaryGoals)
        ? parsed.secondaryGoals
        : [],
      customGoal: parsed.customGoal ?? null,
      availableWeekdays: Array.isArray(parsed.availableWeekdays)
        ? parsed.availableWeekdays
        : [],
      sessionsPerWeek: parsed.sessionsPerWeek ?? null,
      availableEquipment: normalizeAvailableEquipment(
        parsed.availableEquipment,
      ),
      limitations: parsed.limitations ?? null,
      birthYear: parsed.birthYear ?? null,
      weightKg: parsed.weightKg ?? null,
      heightCm: parsed.heightCm ?? null,
    };
  } catch {
    return null;
  }
}

export async function cacheAthleteProfile(
  profile: CachedAthleteProfile,
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    "INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)",
    ATHLETE_PROFILE_KEY,
    JSON.stringify(toCachedAthleteProfile(profile)),
  );
}

export async function clearCachedAthleteProfile(): Promise<void> {
  const db = await getDb();
  await db.runAsync("DELETE FROM meta WHERE key = ?", ATHLETE_PROFILE_KEY);
}
