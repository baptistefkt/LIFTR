import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { ListGroup, ListRow } from "@/components/list-row";
import { SectionHeader } from "@/components/section-header";
import { EmptyState } from "@/components/empty-state";
import { SkeletonRows } from "@/components/skeleton";
import { Badge } from "@/components/badge";
import { Icon, icons } from "@/components/icon";
import { openSession } from "@/lib/open-session";
import { listPrograms, listSessions } from "@/db/repositories";
import { colors } from "@/theme";

type SessionRow = {
  id: string;
  programId: string;
  title: string;
  scheduleDay?: number | null;
};

type ProgramGroup = {
  programId: string;
  programName: string;
  sessions: SessionRow[];
};

export default function CalendarScreen() {
  const [ready, setReady] = useState(false);
  const [groups, setGroups] = useState<ProgramGroup[]>([]);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        const programs = await listPrograms();
        const next: ProgramGroup[] = [];
        for (const program of programs) {
          const sessions = await listSessions(program.id);
          if (sessions.length === 0) continue;
          next.push({
            programId: program.id,
            programName: program.name,
            sessions: sessions.map((session) => ({
              id: session.id,
              programId: program.id,
              title: session.name,
              scheduleDay: session.schedule_day,
            })),
          });
        }
        if (!alive) return;
        setGroups(next);
        setReady(true);
      })();
      return () => {
        alive = false;
      };
    }, []),
  );

  return (
    <Screen>
      <Stack gap="lg">
        <Text variant="bodySecondary">
          Start any session, including one that is not next up.
        </Text>
        {!ready ? (
          <SkeletonRows count={4} />
        ) : groups.length === 0 ? (
          <EmptyState
            icon={icons.calendar}
            title="No sessions yet"
            body="Create a program first, then add sessions you can start from here."
            actionLabel="Go to Programs"
            onAction={() => router.push("/(app)/(tabs)/programs")}
          />
        ) : (
          groups.map((group) => (
            <Stack key={group.programId} gap="sm">
              <SectionHeader title={group.programName} />
              <ListGroup>
                {group.sessions.map((row, index) => (
                  <ListRow
                    key={row.id}
                    title={row.title}
                    leading={
                      <Icon name={icons.play} size={18} color={colors.primary} />
                    }
                    right={
                      row.scheduleDay != null ? (
                        <Badge label={`Day ${row.scheduleDay}`} tone="muted" />
                      ) : undefined
                    }
                    onPress={() => {
                      void openSession(row.id, row.programId);
                    }}
                    last={index === group.sessions.length - 1}
                  />
                ))}
              </ListGroup>
            </Stack>
          ))
        )}
      </Stack>
    </Screen>
  );
}
