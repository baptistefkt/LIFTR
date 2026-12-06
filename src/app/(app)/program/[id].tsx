import { useCallback, useMemo, useState } from "react";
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
import { formatEstimatedDuration } from "@/lib/format";
import { formatWeekdaysShort, parseWeekdays } from "@/lib/weekdays";
import {
  normalizeScheduleMode,
  scheduleModeLabel,
} from "@/lib/schedule-mode";
import {
  createSession,
  deleteProgram,
  getProgram,
  listSessionSummaries,
  setProgramStatus,
  updateProgramScheduleMode,
  type Program,
  type SessionSummary,
} from "@/db/repositories";
import { useT } from "@/providers/i18n-provider";

export default function ProgramDetailScreen() {
  const t = useT();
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

  const name = program?.name ?? t("common.program");
  const isActive = program?.status === "active";
  const scheduleMode = normalizeScheduleMode(program?.schedule_mode);
  const weekdaysUnion = useMemo(() => {
    if (scheduleMode !== "weekly") return null;
    const days = [
      ...new Set(
        sessions.flatMap((session) =>
          parseWeekdays(session.schedule_weekdays),
        ),
      ),
    ].sort((a, b) => a - b);
    return formatWeekdaysShort(days);
  }, [scheduleMode, sessions]);

  const confirmDeleteProgram = () => {
    showDialog({
      title: t("programDetail.deleteTitle", { name }),
      message: t("programDetail.deleteMessage"),
      icon: icons.trash,
      iconTone: "danger",
      actions: [
        {
          label: t("programDetail.deleteAction"),
          variant: "destructive",
          onPress: () => {
            if (!id) return;
            void deleteProgram(id).then(() => {
              router.back();
            });
          },
        },
        { label: t("common.cancel"), variant: "tertiary" },
      ],
    });
  };

  const confirmSwitchMode = () => {
    if (!id) return;
    if (scheduleMode === "weekly") {
      showDialog({
        title: t("programDetail.switchRotationTitle"),
        message: t("programDetail.switchRotationMessage"),
        icon: icons.program,
        actions: [
          {
            label: t("programDetail.useRotation"),
            onPress: () => {
              void updateProgramScheduleMode(id, "rotation").then(reload);
            },
          },
          { label: t("common.cancel"), variant: "tertiary" },
        ],
      });
      return;
    }
    showDialog({
      title: t("programDetail.switchWeeklyTitle"),
      message: t("programDetail.switchWeeklyMessage"),
      icon: icons.program,
      actions: [
        {
          label: t("programDetail.useWeekly"),
          onPress: () => {
            void updateProgramScheduleMode(id, "weekly").then(reload);
          },
        },
        { label: t("common.cancel"), variant: "tertiary" },
      ],
    });
  };

  const subtitle = ready
    ? [
        isActive ? t("common.active") : t("common.inactive"),
        weekdaysUnion
          ? `${scheduleModeLabel(scheduleMode)} · ${weekdaysUnion}`
          : scheduleModeLabel(scheduleMode),
        t("programDetail.sessions", { count: sessions.length }),
      ].join(" · ")
    : undefined;

  return (
    <>
      <RouterStack.Screen options={{ title: "" }} />
      <Screen
        footer={
          <Button
            size="lg"
            label={t("programDetail.addSession")}
            icon={icons.plus}
            onPress={() => setCreating(true)}
          />
        }
      >
        <ScreenHeader
          title={name}
          subtitle={subtitle}
          right={
            <MoreMenu
              label={t("programDetail.options")}
              actions={[
                {
                  id: "toggle-mode",
                  title:
                    scheduleMode === "weekly"
                      ? t("programDetail.useRotation")
                      : t("programDetail.useWeekly"),
                  icon:
                    scheduleMode === "weekly" ? icons.reorder : icons.calendar,
                  onPress: confirmSwitchMode,
                },
                {
                  id: "toggle-active",
                  title: isActive
                    ? t("programDetail.deactivate")
                    : t("programDetail.activate"),
                  icon: isActive ? icons.pause : icons.play,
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
                  title: t("programDetail.deleteAction"),
                  icon: icons.trash,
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
            title={t("programDetail.emptyTitle")}
            body={t("programDetail.emptyBody")}
          />
        ) : (
          <FadeIn>
            <Stack gap="sm">
              {sessions.map((session, index) => {
                const days = parseWeekdays(session.schedule_weekdays);
                const daysLabel = formatWeekdaysShort(days);
                const scheduleLabel =
                  scheduleMode === "weekly"
                    ? (daysLabel ?? t("sessionEdit.needsSchedule"))
                    : null;
                const scheduleTone =
                  scheduleMode === "weekly" && !daysLabel
                    ? "warning"
                    : "accent";
                return (
                  <SessionCard
                    key={session.id}
                    index={index}
                    name={session.name}
                    exerciseCount={session.exercise_count}
                    estimatedDurationLabel={formatEstimatedDuration(
                      session.estimated_duration_sec,
                    )}
                    scheduleLabel={scheduleLabel}
                    scheduleTone={scheduleTone}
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
                );
              })}
            </Stack>
          </FadeIn>
        )}
      </Screen>

      <SessionSheet
        visible={creating}
        title={t("programDetail.newSession")}
        submitLabel={t("programDetail.addSession")}
        scheduleMode={scheduleMode}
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
