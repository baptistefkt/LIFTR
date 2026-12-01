import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { ListGroup, ListRow } from "@/components/list-row";
import { openSession } from "@/lib/open-session";
import { confirmDiscard } from "@/lib/confirm-discard";
import { formatWhen, formatWorkoutLength, workoutStatusLabel } from "@/lib/format";
import {
  getNextSession,
  listPendingRecommendations,
  listRecentWorkoutLogs,
  loadActiveSession,
} from "@/db/repositories";
import type { ActiveSetState } from "@/domain/session/runtime";

export default function HomeScreen() {
  const [ready, setReady] = useState(false);
  const [next, setNext] = useState<Awaited<ReturnType<typeof getNextSession>>>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [recent, setRecent] = useState<
    Awaited<ReturnType<typeof listRecentWorkoutLogs>>
  >([]);
  const [resumable, setResumable] = useState<ActiveSetState | null>(null);

  const reload = useCallback(async () => {
    const [n, recs, logs, active] = await Promise.all([
      getNextSession(),
      listPendingRecommendations(),
      listRecentWorkoutLogs(5),
      loadActiveSession<ActiveSetState>(),
    ]);
    setNext(n);
    setPendingCount(recs.length);
    setRecent(logs);
    setResumable(active && active.phase !== "done" ? active : null);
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
          {resumable ? (
            <Stack gap="sm">
              <Text variant="title">Session in progress</Text>
              <Text variant="bodySecondary">
                {resumable.exercises[resumable.exerciseIndex]?.exercise_name ??
                  "Pick up where you left off."}
              </Text>
              <Button
                label="Resume"
                onPress={() => router.push("/(app)/session")}
              />
              <Button
                label="Discard"
                variant="secondary"
                onPress={() => confirmDiscard(resumable, () => void reload())}
              />
            </Stack>
          ) : (
            <Stack gap="sm">
              <Text variant="title">Next up</Text>
              {next ? (
                <>
                  <ListGroup>
                    <ListRow
                      title={next.name}
                      subtitle={next.program_name}
                      last
                    />
                  </ListGroup>
                  <Button
                    label="Start session"
                    onPress={() => {
                      void openSession(next.id, next.program_id);
                    }}
                  />
                </>
              ) : (
                <Text variant="bodySecondary">
                  Create a program with at least one exercise to start training.
                </Text>
              )}
            </Stack>
          )}

          {pendingCount > 0 ? (
            <ListGroup>
              <ListRow
                title={`${pendingCount} suggestion${pendingCount === 1 ? "" : "s"} ready`}
                subtitle="Review before you change a target"
                onPress={() => router.push("/(app)/(tabs)/progress")}
                last
              />
            </ListGroup>
          ) : null}

          <Button
            label="Open calendar"
            variant="secondary"
            onPress={() => router.push("/(app)/calendar")}
          />

          <Stack gap="sm">
            <Text variant="title">Recent</Text>
            {recent.length === 0 ? (
              <Text variant="caption">No workouts logged yet.</Text>
            ) : (
              <ListGroup>
                {recent.map((log, index) => (
                  <ListRow
                    key={log.id}
                    title={log.session_name ?? "Workout"}
                    subtitle={`${workoutStatusLabel(log.status)} · ${formatWhen(log.started_at)}`}
                    right={formatWorkoutLength(log.started_at, log.completed_at)}
                    last={index === recent.length - 1}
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
