import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { ListGroup, ListRow } from "@/components/list-row";
import { SectionHeader } from "@/components/section-header";
import { EmptyState } from "@/components/empty-state";
import { SkeletonRows } from "@/components/skeleton";
import { Pill } from "@/components/pill";
import { FadeIn } from "@/components/fade-in";
import { icons } from "@/components/icon";
import { openSession } from "@/lib/open-session";
import { formatEstimatedDuration } from "@/lib/format";
import { formatWeekdaysShort, parseWeekdays } from "@/lib/weekdays";
import {
  getNextSession,
  listPrograms,
  listSessionSummaries,
} from "@/db/repositories";
import { normalizeScheduleMode } from "@/lib/schedule-mode";
import { useT } from "@/providers/i18n-provider";
import { sectionGap } from "@/theme";

type SessionRow = {
  id: string;
  programId: string;
  title: string;
  exerciseCount: number;
  estimatedDurationLabel?: string;
  weekdaysLabel: string | null;
};

type ProgramGroup = {
  programId: string;
  programName: string;
  scheduleMode: "weekly" | "rotation";
  sessions: SessionRow[];
};

export default function CalendarScreen() {
  const t = useT();
  const [ready, setReady] = useState(false);
  const [groups, setGroups] = useState<ProgramGroup[]>([]);
  const [nextId, setNextId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        const [programs, next] = await Promise.all([
          listPrograms(),
          getNextSession(),
        ]);
        const result: ProgramGroup[] = [];
        for (const program of programs) {
          const sessions = await listSessionSummaries(program.id);
          if (sessions.length === 0) continue;
          const scheduleMode = normalizeScheduleMode(program.schedule_mode);
          result.push({
            programId: program.id,
            programName: program.name,
            scheduleMode,
            sessions: sessions.map((session) => ({
              id: session.id,
              programId: program.id,
              title: session.name,
              exerciseCount: session.exercise_count,
              estimatedDurationLabel: formatEstimatedDuration(
                session.estimated_duration_sec,
              ),
              weekdaysLabel:
                scheduleMode === "weekly"
                  ? formatWeekdaysShort(
                      parseWeekdays(session.schedule_weekdays),
                    )
                  : null,
            })),
          });
        }
        if (!alive) return;
        setGroups(result);
        setNextId(next?.id ?? null);
        setReady(true);
      })();
      return () => {
        alive = false;
      };
    }, []),
  );

  return (
    <Screen>
      {!ready ? (
        <SkeletonRows count={4} />
      ) : groups.length === 0 ? (
        <EmptyState
          icon={icons.list}
          title={t("calendar.emptyTitle")}
          body={t("calendar.emptyBody")}
          actionLabel={t("calendar.goToPrograms")}
          onAction={() => router.push("/(app)/(tabs)/programs")}
        />
      ) : (
        <FadeIn>
          <Stack style={{ gap: sectionGap }}>
            <Text variant="bodySecondary">{t("calendar.intro")}</Text>
            {groups.map((group) => (
              <Stack key={group.programId} gap="sm">
                <SectionHeader title={group.programName} />
                <ListGroup>
                  {group.sessions.map((row, index) => {
                    const isNext = row.id === nextId;
                    return (
                      <ListRow
                        key={row.id}
                        title={row.title}
                        subtitle={
                          row.exerciseCount === 0
                            ? t("calendar.noExercises")
                            : [
                                t("calendar.exerciseCount", {
                                  count: row.exerciseCount,
                                }),
                                row.estimatedDurationLabel,
                              ]
                                .filter(Boolean)
                                .join(" · ")
                        }
                        icon={icons.play}
                        iconTone={isNext ? "accent" : "neutral"}
                        right={
                          isNext ? (
                            <Pill label={t("calendar.nextUp")} tone="accent" />
                          ) : row.weekdaysLabel ? (
                            <Pill label={row.weekdaysLabel} />
                          ) : group.scheduleMode === "rotation" ? (
                            <Pill label={t("schedule.rotation")} />
                          ) : (
                            <Pill
                              label={t("calendar.needsSchedule")}
                              tone="warning"
                            />
                          )
                        }
                        showChevron={false}
                        onPress={() => {
                          void openSession(row.id, row.programId);
                        }}
                        last={index === group.sessions.length - 1}
                      />
                    );
                  })}
                </ListGroup>
              </Stack>
            ))}
          </Stack>
        </FadeIn>
      )}
    </Screen>
  );
}
