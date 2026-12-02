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
import { SkeletonRows } from "@/components/skeleton";
import { Pill } from "@/components/pill";
import { FadeIn } from "@/components/fade-in";
import { ScreenHeader } from "@/components/screen-header";
import { Button } from "@/components/button";
import { MoreMenu } from "@/components/more-menu";
import { icons } from "@/components/icon";
import { showDialog } from "@/lib/dialog";
import { formatWeekdaysShort, parseWeekdays } from "@/lib/weekdays";
import {
  createSession,
  deleteProgram,
  getProgram,
  listSessionSummaries,
  setProgramStatus,
  type Program,
  type SessionSummary,
} from "@/db/repositories";

export default function ProgramDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [program, setProgram] = useState<Program | null>(null);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [creating, setCreating] = useState(false);
  const [ready, setReady] = useState(false);

  const reload = useCallback(async () => {
    if (!id) return;
    const [row, sessionsRows] = await Promise.all([
      getProgram(id),
      listSessionSummaries(id),
    ]);
    setProgram(row);
    setSessions(sessionsRows);
    setReady(true);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const name = program?.name ?? "Program";
  const isActive = program?.status === "active";

  const confirmDeleteProgram = () => {
    showDialog({
      title: `Delete ${name}?`,
      message:
        "All sessions in it are removed. Past workout logs stay in history.",
      icon: icons.trash,
      iconTone: "danger",
      actions: [
        {
          label: "Delete program",
          variant: "destructive",
          onPress: () => {
            if (!id) return;
            void deleteProgram(id).then(() => {
              router.back();
            });
          },
        },
        { label: "Cancel", variant: "tertiary" },
      ],
    });
  };

  return (
    <>
      <RouterStack.Screen options={{ title: "" }} />
      <Screen
        footer={
          <Button
            size="lg"
            label="Add session"
            icon={icons.plus}
            onPress={() => setCreating(true)}
          />
        }
      >
        <ScreenHeader
          title={name}
          subtitle={
            ready
              ? `${isActive ? "Active" : "Inactive"} · ${sessions.length} session${sessions.length === 1 ? "" : "s"}`
              : undefined
          }
          right={
            <MoreMenu
              label="Program options"
              actions={[
                {
                  id: "toggle-active",
                  title: isActive ? "Deactivate program" : "Activate program",
                  onPress: () => {
                    if (!id) return;
                    void setProgramStatus(
                      id,
                      isActive ? "archived" : "active",
                    ).then(reload);
                  },
                },
                {
                  id: "delete",
                  title: "Delete program",
                  destructive: true,
                  onPress: confirmDeleteProgram,
                },
              ]}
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
          />
        ) : (
          <FadeIn>
            <ListGroup>
              {sessions.map((session, index) => {
                const weekdays = formatWeekdaysShort(
                  parseWeekdays(session.schedule_weekdays),
                );
                return (
                  <ListRow
                    key={session.id}
                    title={session.name}
                    subtitle={exerciseCountLabel(session.exercise_count)}
                    icon={icons.dumbbell}
                    right={
                      weekdays ? <Pill label={weekdays} /> : undefined
                    }
                    onPress={() =>
                      router.push(`/(app)/session-edit/${session.id}`)
                    }
                    last={index === sessions.length - 1}
                  />
                );
              })}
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
