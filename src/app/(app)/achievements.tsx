import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Screen } from "@/components/screen";
import { SkeletonRows } from "@/components/skeleton";
import { AchievementsContent } from "@/components/progression-section";
import {
  getGamificationSummary,
  type GamificationSummary,
} from "@/db/achievements";

export default function AchievementsScreen() {
  const [summary, setSummary] = useState<GamificationSummary | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void getGamificationSummary()
        .then((next) => {
          if (alive) setSummary(next);
        })
        .catch(() => {});
      return () => {
        alive = false;
      };
    }, []),
  );

  return (
    <Screen>
      {summary ? (
        <AchievementsContent summary={summary} />
      ) : (
        <SkeletonRows count={4} />
      )}
    </Screen>
  );
}
