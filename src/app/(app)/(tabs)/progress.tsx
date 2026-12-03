import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { ScreenHeader } from "@/components/screen-header";
import { Text } from "@/components/text";
import { Card } from "@/components/card";
import { Pill } from "@/components/pill";
import { SegmentedControl } from "@/components/segmented-control";
import { ListGroup, ListRow } from "@/components/list-row";
import { RecommendationList } from "@/components/recommendation-list";
import { SectionHeader } from "@/components/section-header";
import { StatSummary } from "@/components/stat-summary";
import { WorkoutLogRow } from "@/components/workout-log-row";
import { SkeletonRows } from "@/components/skeleton";
import { FadeIn } from "@/components/fade-in";
import { EmptyState } from "@/components/empty-state";
import { VolumeChart } from "@/components/volume-chart";
import { LoadTrendChart } from "@/components/load-trend-chart";
import { icons } from "@/components/icon";
import { confirmUnfinishedSession } from "@/lib/confirm-discard";
import { formatWhen } from "@/lib/format";
import {
  getProgressSnapshot,
  listExerciseLoadTrend,
  listPendingRecommendations,
  listPersonalRecords,
  listRecentWorkoutLogs,
  listTopExercisesForTrends,
  listWeeklyVolume,
  loadActiveSession,
  type LoadTrendPoint,
  type PersonalRecord,
  type ProgressSnapshot,
  type Recommendation,
  type WeeklyVolumePoint,
} from "@/db/repositories";
import type { ActiveSetState } from "@/domain/session/runtime";
import { exerciseDisplayName } from "@/i18n/display";
import { useT } from "@/providers/i18n-provider";
import { sectionGap } from "@/theme";

type Tab = "overview" | "history";

export default function ProgressScreen() {
  const t = useT();
  const { tab: tabParam } = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(tabParam === "history" ? "history" : "overview");
  const [ready, setReady] = useState(false);
  const [recs, setRecs] = useState<Recommendation[]>([]);
  const [logs, setLogs] = useState<
    Awaited<ReturnType<typeof listRecentWorkoutLogs>>
  >([]);
  const [snapshot, setSnapshot] = useState<ProgressSnapshot | null>(null);
  const [volume, setVolume] = useState<WeeklyVolumePoint[]>([]);
  const [exercises, setExercises] = useState<
    Awaited<ReturnType<typeof listTopExercisesForTrends>>
  >([]);
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(
    null,
  );
  const selectedExerciseIdRef = useRef(selectedExerciseId);
  selectedExerciseIdRef.current = selectedExerciseId;
  const [trend, setTrend] = useState<LoadTrendPoint[]>([]);
  const [records, setRecords] = useState<PersonalRecord[]>([]);

  const tabs = [
    { value: "overview" as const, label: t("progress.tabOverview") },
    { value: "history" as const, label: t("progress.tabHistory") },
  ];

  const reload = useCallback(async () => {
    const [nextRecs, nextLogs, nextSnapshot, nextVolume, nextExercises, nextRecords] =
      await Promise.all([
        listPendingRecommendations(),
        listRecentWorkoutLogs(20),
        getProgressSnapshot(),
        listWeeklyVolume(8),
        listTopExercisesForTrends(),
        listPersonalRecords(50),
      ]);

    const currentSelected = selectedExerciseIdRef.current;
    const nextSelected =
      currentSelected &&
      nextExercises.some((item) => item.exercise_id === currentSelected)
        ? currentSelected
        : (nextExercises[0]?.exercise_id ?? null);
    const nextTrend = nextSelected
      ? await listExerciseLoadTrend(nextSelected)
      : [];

    setRecs(nextRecs);
    setLogs(nextLogs);
    setSnapshot(nextSnapshot);
    setVolume(nextVolume);
    setExercises(nextExercises);
    setRecords(nextRecords);
    setSelectedExerciseId(nextSelected);
    setTrend(nextTrend);
    setReady(true);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  useEffect(() => {
    if (tabParam === "history" || tabParam === "overview") setTab(tabParam);
  }, [tabParam]);

  async function selectExercise(id: string) {
    setSelectedExerciseId(id);
    selectedExerciseIdRef.current = id;
    const next = await listExerciseLoadTrend(id);
    // Ignore a slow response if the user has already tapped another lift.
    if (selectedExerciseIdRef.current === id) setTrend(next);
  }

  return (
    <Screen safeTop>
      <ScreenHeader title={t("progress.title")} />
      {!ready || !snapshot ? (
        <SkeletonRows count={4} />
      ) : (
        <FadeIn>
          <Stack style={styles.sections}>
            <StatSummary
              items={[
                { label: t("progress.statThisWeek"), value: snapshot.sessionsThisWeek },
                { label: t("progress.statDayStreak"), value: snapshot.streakDays },
                { label: t("progress.statRecords"), value: records.length },
              ]}
            />

            {recs.length > 0 ? (
              <Stack gap="sm">
                <SectionHeader title={t("progress.suggestions")} />
                <RecommendationList items={recs} onChanged={reload} />
              </Stack>
            ) : null}

            <SegmentedControl options={tabs} value={tab} onChange={setTab} />

            {tab === "overview" ? (
              <>
                <Stack gap="sm">
                  <SectionHeader title={t("progress.volume")} />
                  <VolumeChart data={volume} />
                </Stack>

                <Stack gap="sm">
                  <SectionHeader title={t("progress.strength")} />
                  <LoadTrendChart
                    exercises={exercises}
                    selectedId={selectedExerciseId}
                    onSelect={(id) => {
                      void selectExercise(id);
                    }}
                    points={trend}
                  />
                </Stack>

              </>
            ) : (
              <>
                <Stack gap="sm">
                  <SectionHeader title={t("progress.records")} />
                  {records.length === 0 ? (
                    <Card>
                      <EmptyState
                        icon={icons.trophy}
                        title={t("progress.recordsEmptyTitle")}
                        body={t("progress.recordsEmptyBody")}
                      />
                    </Card>
                  ) : (
                    <ListGroup>
                      {records.map((record, index) => (
                        <ListRow
                          key={record.exerciseId}
                          title={exerciseDisplayName(record.exerciseName)}
                          subtitle={formatWhen(record.at)}
                          icon={icons.trophy}
                          right={
                            <View style={styles.record}>
                              <Pill label={t("common.pr")} tone="accent" />
                              <Text variant="label" tabular>
                                {record.loadKg} kg
                              </Text>
                            </View>
                          }
                          showChevron={false}
                          last={index === records.length - 1}
                        />
                      ))}
                    </ListGroup>
                  )}
                </Stack>

                <Stack gap="sm">
                  <SectionHeader title={t("progress.workouts")} />
                  {logs.length === 0 ? (
                    <Card>
                      <EmptyState
                        icon={icons.clock}
                        title={t("progress.workoutsEmptyTitle")}
                        body={t("progress.workoutsEmptyBody")}
                      />
                    </Card>
                  ) : (
                    <ListGroup>
                      {logs.map((log, index) => (
                        <WorkoutLogRow
                          key={log.id}
                          log={log}
                          last={index === logs.length - 1}
                          onPressUnfinished={
                            log.status === "in_progress"
                              ? () => {
                                  void loadActiveSession<ActiveSetState>().then(
                                    (active) => {
                                      if (!active || active.phase === "done") {
                                        return;
                                      }
                                      confirmUnfinishedSession(active, {
                                        onResume: () =>
                                          router.push("/(app)/session"),
                                        onDeleted: () => void reload(),
                                      });
                                    },
                                  );
                                }
                              : undefined
                          }
                        />
                      ))}
                    </ListGroup>
                  )}
                </Stack>
              </>
            )}
          </Stack>
        </FadeIn>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sections: {
    gap: sectionGap,
  },
  record: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});
