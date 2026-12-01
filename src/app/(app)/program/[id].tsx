import { useCallback, useState } from "react";
import {
  Stack as RouterStack,
  router,
  useFocusEffect,
  useLocalSearchParams,
} from "expo-router";
import { Screen } from "@/components/screen";
import { ListGroup, ListRow } from "@/components/list-row";
import { NameSheet } from "@/components/name-sheet";
import { EmptyState } from "@/components/empty-state";
import { IconButton } from "@/components/icon-button";
import { SkeletonRows } from "@/components/skeleton";
import { Pill } from "@/components/pill";
import { FadeIn } from "@/components/fade-in";
import { ScreenHeader } from "@/components/screen-header";
import { icons } from "@/components/icon";
import {
  createSession,
  getProgram,
  listSessionSummaries,
  type SessionSummary,
} from "@/db/repositories";

export default function ProgramDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [name, setName] = useState("");
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [creating, setCreating] = useState(false);
  const [ready, setReady] = useState(false);

  const reload = useCallback(async () => {
    if (!id) return;
    const [program, rows] = await Promise.all([
      getProgram(id),
      listSessionSummaries(id),
    ]);
    if (program) setName(program.name);
    setSessions(rows);
    setReady(true);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return (
    <>
      <RouterStack.Screen options={{ title: "" }} />
      <Screen>
        <ScreenHeader
          title={name || "Program"}
          subtitle={
            ready
              ? `${sessions.length} session${sessions.length === 1 ? "" : "s"}`
              : undefined
          }
          right={
            <IconButton
              icon={icons.plus}
              label="Add session"
              variant="accent"
              onPress={() => setCreating(true)}
            />
          }
        />
        {!ready ? (
          <SkeletonRows count={3} />
        ) : sessions.length === 0 ? (
          <EmptyState
            icon={icons.list}
            title="No sessions yet"
            body="Add the days you want to repeat, like Push or Legs."
            actionLabel="Add session"
            onAction={() => setCreating(true)}
          />
        ) : (
          <FadeIn>
            <ListGroup>
              {sessions.map((session, index) => (
                <ListRow
                  key={session.id}
                  title={session.name}
                  subtitle={exerciseCountLabel(session.exercise_count)}
                  icon={icons.dumbbell}
                  right={
                    session.schedule_day != null ? (
                      <Pill label={`Day ${session.schedule_day}`} />
                    ) : undefined
                  }
                  onPress={() =>
                    router.push(`/(app)/session-edit/${session.id}`)
                  }
                  last={index === sessions.length - 1}
                />
              ))}
            </ListGroup>
          </FadeIn>
        )}
      </Screen>

      <NameSheet
        visible={creating}
        title="New session"
        label="Session name"
        placeholder="Push"
        submitLabel="Add session"
        onCancel={() => setCreating(false)}
        onSubmit={async (sessionName) => {
          if (!id) return;
          const sessionId = await createSession(id, sessionName);
          setCreating(false);
          await reload();
          router.push(`/(app)/session-edit/${sessionId}`);
        }}
      />
    </>
  );
}

function exerciseCountLabel(count: number) {
  if (count === 0) return "No exercises yet";
  return `${count} exercise${count === 1 ? "" : "s"}`;
}
