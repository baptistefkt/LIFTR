import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { ListGroup, ListRow } from "@/components/list-row";
import { RecommendationList } from "@/components/recommendation-list";
import { formatWhen, formatWorkoutLength, workoutStatusLabel } from "@/lib/format";
import {
  listPendingRecommendations,
  listRecentWorkoutLogs,
  type Recommendation,
} from "@/db/repositories";

export default function ProgressScreen() {
  const [ready, setReady] = useState(false);
  const [recs, setRecs] = useState<Recommendation[]>([]);
  const [logs, setLogs] = useState<
    Awaited<ReturnType<typeof listRecentWorkoutLogs>>
  >([]);

  const reload = useCallback(async () => {
    setRecs(await listPendingRecommendations());
    setLogs(await listRecentWorkoutLogs(20));
    setReady(true);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return (
    <Screen>
      {!ready ? (
        <Text variant="bodySecondary">Loading…</Text>
      ) : (
        <Stack gap="lg">
          <Stack gap="sm">
            <Text variant="title">Suggestions</Text>
            {recs.length === 0 ? (
              <Text variant="bodySecondary">
                Nothing to review. Suggestions show up after a few consistent sessions.
              </Text>
            ) : (
              <RecommendationList items={recs} onChanged={reload} />
            )}
          </Stack>

          <Stack gap="sm">
            <Text variant="title">History</Text>
            {logs.length === 0 ? (
              <Text variant="caption">No workouts logged yet.</Text>
            ) : (
              <ListGroup>
                {logs.map((log, index) => (
                  <ListRow
                    key={log.id}
                    title={log.session_name ?? "Workout"}
                    subtitle={`${workoutStatusLabel(log.status)} · ${formatWhen(log.started_at)}`}
                    right={formatWorkoutLength(log.started_at, log.completed_at)}
                    last={index === logs.length - 1}
                  />
                ))}
              </ListGroup>
            )}
          </Stack>
        </Stack>
      )}
    </Screen>
  );
}
