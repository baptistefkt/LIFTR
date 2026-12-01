import { useCallback, useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { RecommendationList } from "@/components/recommendation-list";
import { SkeletonRows } from "@/components/skeleton";
import {
  listPendingRecommendations,
  listWorkoutExercises,
  updateRecommendationStatus,
  type Recommendation,
} from "@/db/repositories";

export default function PreStartScreen() {
  const { sessionId, programId } = useLocalSearchParams<{
    sessionId: string;
    programId?: string;
  }>();
  const [ready, setReady] = useState(false);
  const [recs, setRecs] = useState<Recommendation[]>([]);

  const load = useCallback(async () => {
    if (!sessionId) return;
    const exercises = await listWorkoutExercises(sessionId);
    const ids = new Set(exercises.map((exercise) => exercise.exercise_id));
    const pending = (await listPendingRecommendations()).filter((rec) =>
      ids.has(rec.exercise_id),
    );
    if (pending.length === 0) {
      router.replace({
        pathname: "/(app)/session",
        params: { sessionId, programId },
      });
      return;
    }
    setRecs(pending);
    setReady(true);
  }, [programId, sessionId]);

  useEffect(() => {
    void load();
  }, [load]);

  const start = () => {
    router.replace({
      pathname: "/(app)/session",
      params: { sessionId, programId },
    });
  };

  return (
    <Screen>
      {!ready ? (
        <SkeletonRows count={3} />
      ) : (
        <Stack gap="md">
          <Text variant="bodySecondary">
            These suggestions are for this session. Later keeps the current targets.
          </Text>
          <RecommendationList items={recs} onChanged={load} />
          <Button
            label="Accept all and start"
            onPress={async () => {
              for (const rec of recs) {
                await updateRecommendationStatus(rec.id, "accepted");
              }
              start();
            }}
          />
          <Button label="Later — start anyway" variant="secondary" onPress={start} />
        </Stack>
      )}
    </Screen>
  );
}
