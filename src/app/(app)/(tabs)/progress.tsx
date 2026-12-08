import { useCallback, useRef, useState } from "react";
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
import { WorkoutComparisonSheet } from "@/components/workout-comparison-sheet";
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
  getWorkoutComparison,
  listExerciseMetricTrend,
  listPendingRecommendations,
  listPersonalRecords,
  listRecentWorkoutLogs,
  listTopExercisesForTrends,
  listWeeklyVolume,
  loadActiveSession,
  type MetricTrendKind,
  type MetricTrendPoint,
  type PersonalRecord,
  type ProgressSnapshot,
  type Recommendation,
  type WeeklyVolumePoint,
  type WorkoutComparison,
} from "@/db/repositories";
import type { ActiveSetState } from "@/domain/session/runtime";
import { exerciseDisplayName } from "@/i18n/display";
import { useT } from "@/providers/i18n-provider";
import { sectionGap } from "@/theme";

type Tab = "overview" | "history";

function defaultMetricForExercise(
  exercise?: { tracking_mode?: "reps" | "duration" } | null,
): MetricTrendKind {
  return exercise?.tracking_mode === "duration" ? "duration" : "load";
}

function parseTab(value: string | undefined): Tab {
  return value === "history" ? "history" : "overview";
}

export default function ProgressScreen() {
  const t = useT();
  const { tab: tabParam } = useLocalSearchParams<{ tab?: string }>();
  const tab = parseTab(Array.isArray(tabParam) ? tabParam[0] : tabParam);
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
  const [metric, setMetric] = useState<MetricTrendKind>("load");
  const [trend, setTrend] = useState<MetricTrendPoint[]>([]);
  const [records, setRecords] = useState<PersonalRecord[]>([]);
  const [comparison, setComparison] = useState<WorkoutComparison | null>(null);
  // Latest selection for async race checks — mutated only in handlers / reload.
  const selectionRef = useRef<{
    exerciseId: string | null;
    metric: MetricTrendKind;
  }>({ exerciseId: null, metric: "load" });
  const requestIdRef = useRef(0);

  const tabs = [
    { value: "overview" as const, label: t("progress.tabOverview") },
    { value: "history" as const, label: t("progress.tabHistory") },
  ];

  const reload = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    const [nextRecs, nextLogs, nextSnapshot, nextVolume, nextExercises, nextRecords] =
      await Promise.all([
        listPendingRecommendations(),
        listRecentWorkoutLogs(20),
        getProgressSnapshot(),
        listWeeklyVolume(8),
        listTopExercisesForTrends(),
        listPersonalRecords(50),
      ]);
    if (requestId !== requestIdRef.current) return;

    const currentSelected = selectionRef.current.exerciseId;
    const nextSelected =
      currentSelected &&
      nextExercises.some((item) => item.exercise_id === currentSelected)
        ? currentSelected
        : (nextExercises[0]?.exercise_id ?? null);
    const selectedExercise = nextExercises.find(
      (item) => item.exercise_id === nextSelected,
    );
    let nextMetric = selectionRef.current.metric;
    if (
      nextMetric === "duration" &&
      selectedExercise?.tracking_mode !== "duration"
    ) {
      nextMetric = "load";
    } else if (
      nextMetric === "reps" &&
      selectedExercise?.tracking_mode === "duration"
    ) {
      nextMetric = "duration";
    } else if (!currentSelected) {
      nextMetric = defaultMetricForExercise(selectedExercise);
    }
    const nextTrend = nextSelected
      ? await listExerciseMetricTrend(nextSelected, nextMetric)
      : [];
    if (requestId !== requestIdRef.current) return;

    selectionRef.current = { exerciseId: nextSelected, metric: nextMetric };
    setRecs(nextRecs);
    setLogs(nextLogs);
    setSnapshot(nextSnapshot);
    setVolume(nextVolume);
    setExercises(nextExercises);
    setRecords(nextRecords);
    setSelectedExerciseId(nextSelected);
    setMetric(nextMetric);
    setTrend(nextTrend);
    setReady(true);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  function setTab(next: Tab) {
    router.setParams({ tab: next });
  }

  async function selectExercise(id: string) {
    const exercise = exercises.find((item) => item.exercise_id === id);
    let nextMetric = selectionRef.current.metric;
    if (exercise?.tracking_mode === "duration" && nextMetric === "reps") {
      nextMetric = "duration";
    } else if (
      exercise?.tracking_mode !== "duration" &&
      nextMetric === "duration"
    ) {
      nextMetric = "load";
    }
    selectionRef.current = { exerciseId: id, metric: nextMetric };
    setSelectedExerciseId(id);
    setMetric(nextMetric);
    const requestId = ++requestIdRef.current;
    const next = await listExerciseMetricTrend(id, nextMetric);
    if (requestId !== requestIdRef.current) return;
    if (selectionRef.current.exerciseId === id) setTrend(next);
  }

  async function selectMetric(nextMetric: MetricTrendKind) {
    const id = selectionRef.current.exerciseId;
    selectionRef.current = { exerciseId: id, metric: nextMetric };
    setMetric(nextMetric);
    if (!id) {
      setTrend([]);
      return;
    }
    const requestId = ++requestIdRef.current;
    const next = await listExerciseMetricTrend(id, nextMetric);
    if (requestId !== requestIdRef.current) return;
    if (
      selectionRef.current.exerciseId === id &&
      selectionRef.current.metric === nextMetric
    ) {
      setTrend(next);
    }
  }

  async function openComparison(workoutLogId: string) {
    const detail = await getWorkoutComparison(workoutLogId);
    if (detail) setComparison(detail);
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
                { label: t("progress.statWeekStreak"), value: snapshot.streakWeeks },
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
                  <SectionHeader title={t("progress.trends")} />
                  <LoadTrendChart
                    exercises={exercises}
                    selectedId={selectedExerciseId}
                    onSelect={(id) => {
                      void selectExercise(id);
                    }}
                    points={trend}
                    metric={metric}
                    onMetricChange={(next) => {
                      void selectMetric(next);
                    }}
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
                          onPressCompleted={
                            log.status === "completed"
                              ? () => {
                                  void openComparison(log.id);
                                }
                              : undefined
                          }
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

      <WorkoutComparisonSheet
        comparison={comparison}
        onDismiss={() => setComparison(null)}
      />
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
