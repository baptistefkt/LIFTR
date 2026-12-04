import { useEffect } from "react";
import {
  cacheAthleteProfile,
  toCachedAthleteProfile,
  type CachedAthleteProfile,
} from "@/domain/athlete-profile-store";

/** Persist Convex athleteProfiles.mine into SQLite for the offline engine. */
export function useHydrateAthleteProfileCache(
  profile: CachedAthleteProfile | null | undefined,
) {
  useEffect(() => {
    if (!profile) return;
    void cacheAthleteProfile(toCachedAthleteProfile(profile));
  }, [profile]);
}
