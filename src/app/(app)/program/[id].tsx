import { useCallback, useState } from "react";
import { Stack as RouterStack, router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { ListGroup, ListRow } from "@/components/list-row";
import { NameForm } from "@/components/name-form";
import {
  createSession,
  getProgram,
  listSessions,
  type SessionTemplate,
} from "@/db/repositories";

export default function ProgramDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [name, setName] = useState("Program");
  const [sessions, setSessions] = useState<SessionTemplate[]>([]);
  const [creating, setCreating] = useState(false);
  const [ready, setReady] = useState(false);

  const reload = useCallback(async () => {
    if (!id) return;
    const [program, rows] = await Promise.all([getProgram(id), listSessions(id)]);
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
        <Text variant="title">Sessions</Text>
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
          <Text variant="bodySecondary">Loading…</Text>
        ) : sessions.length === 0 ? (
          <Text variant="bodySecondary">
            No sessions yet. Add the days you want to repeat, like Push or Legs.
          </Text>
        ) : (
          <ListGroup>
            {sessions.map((session, index) => (
              <ListRow
                key={session.id}
                title={session.name}
                onPress={() => router.push(`/(app)/session-edit/${session.id}`)}
                right="Edit"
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
