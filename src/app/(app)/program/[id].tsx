import { useCallback, useState } from "react";
import {
  Stack as RouterStack,
  router,
  useFocusEffect,
  useLocalSearchParams,
} from "expo-router";
import { Screen } from "@/components/screen";
import { EmptyState } from "@/components/empty-state";
import { SkeletonRows } from "@/components/skeleton";
import { FadeIn } from "@/components/fade-in";
import { ScreenHeader } from "@/components/screen-header";
import { Button } from "@/components/button";
import { MoreMenu } from "@/components/more-menu";
import { SessionCard } from "@/components/session-card";
import { SessionSheet } from "@/components/session-sheet";
import { Stack } from "@/components/stack";
import { icons } from "@/components/icon";
import { showDialog } from "@/lib/dialog";
import { openSession } from "@/lib/open-session";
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
            <Stack gap="sm">
              {sessions.map((session, index) => (
                <SessionCard
                  key={session.id}
                  index={index}
                  name={session.name}
                  exerciseCount={session.exercise_count}
                  weekdaysLabel={formatWeekdaysShort(
                    parseWeekdays(session.schedule_weekdays),
                  )}
                  onPress={() =>
                    router.push(`/(app)/session-edit/${session.id}`)
                  }
                  onStart={
                    isActive && session.exercise_count > 0
                      ? () => {
                          void openSession(session.id, session.program_id);
                        }
                      : undefined
                  }
                />
              ))}
            </Stack>
          </FadeIn>
        )}
      </Screen>

      <SessionSheet
        visible={creating}
        title="New session"
        submitLabel="Add session"
        onCancel={() => setCreating(false)}
        onSubmit={async ({ name: sessionName, weekdays }) => {
          if (!id) return;
          const sessionId = await createSession(id, sessionName, weekdays);
          setCreating(false);
          await reload();
          router.push(`/(app)/session-edit/${sessionId}`);
        }}
      />
    </>
  );
}
