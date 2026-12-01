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
  const [accepting, setAccepting] = useState(false);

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
    <Screen
      footer={
        ready ? (
          <>
            <Button
              size="lg"
              label="Accept all and start"
              loading={accepting}
              onPress={async () => {
                setAccepting(true);
                try {
                  for (const rec of recs) {
                    await updateRecommendationStatus(rec.id, "accepted");
                  }
                  start();
                } finally {
                  setAccepting(false);
                }
              }}
            />
            <Button
              label="Start without changes"
              variant="tertiary"
              onPress={start}
            />
          </>
        ) : undefined
      }
    >
      {!ready ? (
        <SkeletonRows count={3} />
      ) : (
        <Stack gap="md">
          <Stack gap="xxs">
            <Text variant="title">Before you start</Text>
            <Text variant="bodySecondary">
              Suggested changes for this session. Starting without them keeps
              your current targets.
            </Text>
          </Stack>
          <RecommendationList items={recs} onChanged={load} />
        </Stack>
      )}
    </Screen>
  );
}
