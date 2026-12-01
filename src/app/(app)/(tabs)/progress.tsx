import { useCallback, useState } from "react";
import { StyleSheet } from "react-native";
import { useFocusEffect } from "expo-router";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { ListGroup, ListRow } from "@/components/list-row";
import { RecommendationList } from "@/components/recommendation-list";
import { SectionHeader } from "@/components/section-header";
import { StatCard } from "@/components/stat-card";
import { SkeletonRows } from "@/components/skeleton";
import { FadeIn } from "@/components/fade-in";
import { EmptyState } from "@/components/empty-state";
import { VolumeChart } from "@/components/volume-chart";
import { LoadTrendChart } from "@/components/load-trend-chart";
import { Icon, icons } from "@/components/icon";
import { formatWhen, formatWorkoutLength, workoutStatusLabel } from "@/lib/format";
import {
  getProgressSnapshot,
  listExerciseLoadTrend,
  listPendingRecommendations,
  listPersonalRecords,
  listRecentWorkoutLogs,
  listTopExercisesForTrends,
  listWeeklyVolume,
  type LoadTrendPoint,
  type PersonalRecord,
  type ProgressSnapshot,
  type Recommendation,
  type WeeklyVolumePoint,
} from "@/db/repositories";
import { colors } from "@/theme";

export default function ProgressScreen() {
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

    const nextSelected =
      selectedExerciseId &&
      nextExercises.some((item) => item.exercise_id === selectedExerciseId)
        ? selectedExerciseId
        : (nextExercises[0]?.exercise_id ?? null);

    const nextTrend = nextSelected
      ? await listExerciseLoadTrend(nextSelected)
      : [];

    setRecs(nextRecs);
    setLogs(nextLogs);
    setSnapshot(nextSnapshot);
    setVolume(nextVolume);
    setExercises(nextExercises);
    setSelectedExerciseId(nextSelected);
    setTrend(nextTrend);
    setRecords(nextRecords);
    setReady(true);
  }, [selectedExerciseId]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  async function selectExercise(id: string) {
    setSelectedExerciseId(id);
    setTrend(await listExerciseLoadTrend(id));
  }

  return (
    <Screen safeTop>
      {!ready || !snapshot ? (
        <SkeletonRows count={4} />
      ) : (
        <FadeIn>
          <Stack gap="lg">
            <Stack horizontal gap="sm" style={styles.stats}>
              <StatCard
                label="This week"
                value={snapshot.sessionsThisWeek}
                icon={icons.workout}
                compact
              />
              <StatCard
                label="Streak"
                value={`${snapshot.streakDays}d`}
                icon={icons.flame}
                compact
              />
              <StatCard
                label="Suggestions"
                value={snapshot.pendingSuggestions}
                icon={icons.sparkles}
                compact
              />
            </Stack>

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

            <Stack gap="sm">
              <SectionHeader title="Records" />
              {records.length === 0 ? (
                <EmptyState
                  icon={icons.trophy}
                  title="No PRs yet"
                  body="Hit a heavier set and it will land here."
                />
              ) : (
                <ListGroup>
                  {records.map((record, index) => (
                    <ListRow
                      key={record.exerciseId}
                      title={record.exerciseName}
                      subtitle={formatWhen(record.at)}
                      leading={
                        <Icon
                          name={icons.trophy}
                          size={18}
                          color={colors.warning}
                        />
                      }
                      right={`${record.loadKg} kg`}
                      showChevron={false}
                      last={index === records.length - 1}
                    />
                  ))}
                </ListGroup>
              )}
            </Stack>

            <Stack gap="sm">
              <SectionHeader title="Suggestions" />
              {recs.length === 0 ? (
                <Text variant="bodySecondary">
                  Nothing to review. Suggestions show up after a few consistent
                  sessions.
                </Text>
              ) : (
                <RecommendationList items={recs} onChanged={reload} />
              )}
            </Stack>

            <Stack gap="sm">
              <SectionHeader title="History" />
              {logs.length === 0 ? (
                <EmptyState
                  icon={icons.clock}
                  title="No workouts yet"
                  body="Finish a session and your history will appear here."
                />
              ) : (
                <ListGroup>
                  {logs.map((log, index) => (
                    <ListRow
                      key={log.id}
                      title={log.session_name ?? "Workout"}
                      subtitle={`${workoutStatusLabel(log.status)} · ${formatWhen(log.started_at)}`}
                      leading={
                        <Icon
                          name={statusIcon(log.status)}
                          size={18}
                          color={statusColor(log.status)}
                        />
                      }
                      right={formatWorkoutLength(
                        log.started_at,
                        log.completed_at,
                      )}
                      showChevron={false}
                      last={index === logs.length - 1}
                    />
                  ))}
                </ListGroup>
              )}
            </Stack>
          </Stack>
        </FadeIn>
      )}
    </Screen>
  );
}

function statusIcon(status: string) {
  if (status === "completed") return icons.completed;
  if (status === "interrupted") return icons.interrupted;
  return icons.inProgress;
}

function statusColor(status: string) {
  if (status === "completed") return colors.primary;
  if (status === "interrupted") return colors.warning;
  return colors.textMuted;
}

const styles = StyleSheet.create({
  stats: {
    alignItems: "stretch",
  },
});
