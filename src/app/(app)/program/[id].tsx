import { useCallback, useState } from "react";
import {
  Stack as RouterStack,
  router,
  useFocusEffect,
  useLocalSearchParams,
} from "expo-router";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Button } from "@/components/button";
import { ListGroup, ListRow } from "@/components/list-row";
import { NameForm } from "@/components/name-form";
import { SectionHeader } from "@/components/section-header";
import { EmptyState } from "@/components/empty-state";
import { SkeletonRows } from "@/components/skeleton";
import { Badge } from "@/components/badge";
import { Icon, icons } from "@/components/icon";
import {
  createSession,
  getProgram,
  listSessions,
  type SessionTemplate,
} from "@/db/repositories";
import { colors } from "@/theme";

export default function ProgramDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [name, setName] = useState("Program");
  const [sessions, setSessions] = useState<SessionTemplate[]>([]);
  const [creating, setCreating] = useState(false);
  const [ready, setReady] = useState(false);

  const reload = useCallback(async () => {
    if (!id) return;
    const [program, rows] = await Promise.all([
      getProgram(id),
      listSessions(id),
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
      <RouterStack.Screen options={{ title: name }} />
      <Screen>
        <Stack gap="md">
          <SectionHeader title="Sessions" />
          {creating ? (
            <NameForm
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
          ) : (
            <Button label="Add session" onPress={() => setCreating(true)} />
          )}
          {!ready ? (
            <SkeletonRows count={3} />
          ) : sessions.length === 0 ? (
            <EmptyState
              icon={icons.list}
              title="No sessions yet"
              body="Add the days you want to repeat, like Push or Legs."
              actionLabel={creating ? undefined : "Add session"}
              onAction={creating ? undefined : () => setCreating(true)}
            />
          ) : (
            <ListGroup>
              {sessions.map((session, index) => (
                <ListRow
                  key={session.id}
                  title={session.name}
                  subtitle={
                    session.schedule_day != null
                      ? `Day ${session.schedule_day}`
                      : undefined
                  }
                  leading={
                    <Icon name={icons.list} size={18} color={colors.primary} />
                  }
                  right={
                    session.schedule_day != null ? (
                      <Badge label={`D${session.schedule_day}`} tone="muted" />
                    ) : undefined
                  }
                  onPress={() =>
                    router.push(`/(app)/session-edit/${session.id}`)
                  }
                  last={index === sessions.length - 1}
                />
              ))}
            </ListGroup>
          )}
        </Stack>
      </Screen>
    </>
  );
}
