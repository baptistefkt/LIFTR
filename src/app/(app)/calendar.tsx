import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { ListGroup, ListRow } from "@/components/list-row";
import { openSession } from "@/lib/open-session";
import { listPrograms, listSessions } from "@/db/repositories";

export default function CalendarScreen() {
  const [ready, setReady] = useState(false);
  const [rows, setRows] = useState<
    { id: string; programId: string; title: string; subtitle: string }[]
  >([]);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        const programs = await listPrograms();
        const next: {
          id: string;
          programId: string;
          title: string;
          subtitle: string;
        }[] = [];
        for (const program of programs) {
          const sessions = await listSessions(program.id);
          for (const session of sessions) {
            next.push({
              id: session.id,
              programId: program.id,
              title: session.name,
              subtitle:
                session.schedule_day != null
                  ? `${program.name} · day ${session.schedule_day}`
                  : program.name,
            });
          }
        }
        if (!alive) return;
        setRows(next);
        setReady(true);
      })();
      return () => {
        alive = false;
      };
    }, []),
  );

  return (
    <Screen>
      <Stack gap="md">
        <Text variant="bodySecondary">
          Start any session, including one that is not next up.
        </Text>
        {!ready ? (
          <Text variant="bodySecondary">Loading…</Text>
        ) : rows.length === 0 ? (
          <Text variant="bodySecondary">
            No sessions yet. Create a program first.
          </Text>
        ) : (
          <ListGroup>
            {rows.map((row, index) => (
              <ListRow
                key={row.id}
                title={row.title}
                subtitle={row.subtitle}
                onPress={() => {
                  void openSession(row.id, row.programId);
                }}
                last={index === rows.length - 1}
              />
            ))}
          </ListGroup>
        )}
      </Stack>
    </Screen>
  );
}
