import { useCallback, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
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
import { useT } from "@/providers/i18n-provider";

export default function PreStartScreen() {
  const t = useT();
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

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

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
              label={t("preStart.acceptAll")}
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
              label={t("preStart.startWithout")}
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
            <Text variant="title">{t("preStart.title")}</Text>
            <Text variant="bodySecondary">{t("preStart.body")}</Text>
          </Stack>
          <RecommendationList items={recs} onChanged={load} />
        </Stack>
      )}
    </Screen>
  );
}
