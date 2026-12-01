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
import { sectionGap } from "@/theme";

type Tab = "overview" | "history";

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "history", label: "History" },
] as const;

export default function ProgressScreen() {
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

  const reload = useCallback(async () => {
    const [nextRecs, nextLogs, nextSnapshot, nextVolume, nextExercises, nextRecords] =
      await Promise.all([
        listPendingRecommendations(),
        listRecentWorkoutLogs(20),
        getProgressSnapshot(),
        listWeeklyVolume(8),
        listTopExercisesForTrends(),
        listPersonalRecords(),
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
    setTrend(await listExerciseLoadTrend(id));
  }

  return (
    <Screen safeTop>
      <ScreenHeader title="Progress" />
      {!ready || !snapshot ? (
        <SkeletonRows count={4} />
      ) : (
        <FadeIn>
          <Stack style={styles.sections}>
            <StatSummary
              items={[
                { label: "This week", value: snapshot.sessionsThisWeek },
                { label: "Day streak", value: snapshot.streakDays },
                { label: "Records", value: records.length },
              ]}
            />

            {recs.length > 0 ? (
              <Stack gap="sm">
                <SectionHeader title="Suggestions" />
                <RecommendationList items={recs} onChanged={reload} />
              </Stack>
            ) : null}

            <SegmentedControl options={TABS} value={tab} onChange={setTab} />

            {tab === "overview" ? (
              <>
                <Stack gap="sm">
                  <SectionHeader title="Volume" />
                  <VolumeChart data={volume} />
                </Stack>

                <Stack gap="sm">
                  <SectionHeader title="Strength" />
                  <LoadTrendChart
                    exercises={exercises}
                    selectedId={selectedExerciseId}
                    onSelect={(id) => {
                      void selectExercise(id);
                    }}
                    points={trend}
                  />
                </Stack>

                {recs.length === 0 ? (
                  <Card>
                    <Text variant="bodySecondary">
                      No suggestions to review. They show up after a few
                      consistent sessions.
                    </Text>
                  </Card>
                ) : null}
              </>
            ) : (
              <>
                <Stack gap="sm">
                  <SectionHeader title="Records" />
                  {records.length === 0 ? (
                    <Card>
                      <EmptyState
                        icon={icons.trophy}
                        title="No records yet"
                        body="Lift a heavier set and it will land here."
                      />
                    </Card>
                  ) : (
                    <ListGroup>
                      {records.map((record, index) => (
                        <ListRow
                          key={record.exerciseId}
                          title={record.exerciseName}
                          subtitle={formatWhen(record.at)}
                          icon={icons.trophy}
                          right={
                            <View style={styles.record}>
                              <Pill label="PR" tone="accent" />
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
                  <SectionHeader title="Workouts" />
                  {logs.length === 0 ? (
                    <Card>
                      <EmptyState
                        icon={icons.clock}
                        title="No workouts yet"
                        body="Finish a session and your history will appear here."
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
