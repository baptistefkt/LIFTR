import { useCallback, useMemo, useState } from "react";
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
import { Sheet } from "@/components/sheet";
import { Button } from "@/components/button";
import { Chip } from "@/components/chip";
import { icons } from "@/components/icon";
import { openSession } from "@/lib/open-session";
import { formatEstimatedDuration } from "@/lib/format";
import { showToast } from "@/lib/toast";
import {
  addLocalDays,
  formatLocalDate,
  formatWeekdaysShort,
  parseWeekdays,
  todayWeekdayIndex,
  weekdayShortLabel,
} from "@/lib/weekdays";
import {
  cancelScheduleEntryForDate,
  getNextSession,
  listPrograms,
  listSessionSummaries,
  rescheduleSessionToDate,
  resolveSessionsForDate,
} from "@/db/repositories";
import { normalizeScheduleMode } from "@/lib/schedule-mode";
import { useT } from "@/providers/i18n-provider";
import { sectionGap, spacing } from "@/theme";
import { StyleSheet, View } from "react-native";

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
  const [todayIds, setTodayIds] = useState<Set<string>>(new Set());
  const [rescheduleTarget, setRescheduleTarget] = useState<SessionRow | null>(
    null,
  );
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const dateOptions = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 14 }, (_, index) => {
      const date = addLocalDays(today, index);
      return {
        key: formatLocalDate(date),
        label:
          index === 0
            ? t("calendar.today")
            : index === 1
              ? t("calendar.tomorrow")
              : `${weekdayShortLabel(todayWeekdayIndex(date))} ${date.getDate()}/${date.getMonth() + 1}`,
      };
    });
  }, [t]);

  const reload = useCallback(async () => {
    const [programs, next, todaySessions] = await Promise.all([
      listPrograms(),
      getNextSession(),
      resolveSessionsForDate(formatLocalDate()),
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
              ? formatWeekdaysShort(parseWeekdays(session.schedule_weekdays))
              : null,
        })),
      });
    }
    setGroups(result);
    setNextId(next?.id ?? null);
    setTodayIds(new Set(todaySessions.map((session) => session.id)));
    setReady(true);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void reload().then(() => {
        if (!alive) return;
      });
      return () => {
        alive = false;
      };
    }, [reload]),
  );

  const openReschedule = (row: SessionRow) => {
    setRescheduleTarget(row);
    setPickedDate(formatLocalDate(addLocalDays(new Date(), 1)));
  };

  const commitReschedule = async () => {
    if (!rescheduleTarget || !pickedDate || saving) return;
    setSaving(true);
    try {
      await rescheduleSessionToDate(rescheduleTarget.id, pickedDate);
      showToast({
        message: t("calendar.rescheduledToast", {
          name: rescheduleTarget.title,
          date: pickedDate,
        }),
        tone: "accent",
      });
      setRescheduleTarget(null);
      await reload();
    } finally {
      setSaving(false);
    }
  };

  const skipToday = async () => {
    if (!rescheduleTarget || saving) return;
    setSaving(true);
    try {
      await cancelScheduleEntryForDate(
        rescheduleTarget.id,
        formatLocalDate(),
      );
      showToast({ message: t("calendar.skippedTodayToast") });
      setRescheduleTarget(null);
      await reload();
    } finally {
      setSaving(false);
    }
  };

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
                    const dueToday = todayIds.has(row.id);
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
                        iconTone={isNext || dueToday ? "accent" : "neutral"}
                        right={
                          dueToday ? (
                            <Pill
                              label={t("calendar.dueToday")}
                              tone="accent"
                            />
                          ) : isNext ? (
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
                        onLongPress={() => openReschedule(row)}
                        last={index === group.sessions.length - 1}
                      />
                    );
                  })}
                </ListGroup>
              </Stack>
            ))}
            <Text variant="caption">{t("calendar.rescheduleHint")}</Text>
          </Stack>
        </FadeIn>
      )}

      <Sheet
        visible={rescheduleTarget != null}
        onDismiss={() => setRescheduleTarget(null)}
        size="fit"
      >
        {rescheduleTarget ? (
          <Stack gap="md">
            <Stack gap="xxs">
              <Text variant="eyebrow">{t("calendar.reschedule")}</Text>
              <Text variant="title">{rescheduleTarget.title}</Text>
              <Text variant="bodySecondary">
                {t("calendar.rescheduleBody")}
              </Text>
            </Stack>
            <View style={styles.chips}>
              {dateOptions.map((option) => (
                <Chip
                  key={option.key}
                  label={option.label}
                  selected={pickedDate === option.key}
                  onPress={() => setPickedDate(option.key)}
                />
              ))}
            </View>
            <Button
              size="lg"
              label={t("calendar.confirmReschedule")}
              loading={saving}
              disabled={!pickedDate}
              onPress={() => {
                void commitReschedule();
              }}
            />
            <Button
              label={t("calendar.skipToday")}
              variant="secondary"
              disabled={saving}
              onPress={() => {
                void skipToday();
              }}
            />
            <Button
              label={t("common.cancel")}
              variant="tertiary"
              onPress={() => setRescheduleTarget(null)}
            />
          </Stack>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
});
