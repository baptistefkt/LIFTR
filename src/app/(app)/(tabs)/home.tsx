import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { ListGroup, ListRow } from "@/components/list-row";
import { SectionHeader } from "@/components/section-header";
import { Badge } from "@/components/badge";
import { EmptyState } from "@/components/empty-state";
import { SkeletonRows } from "@/components/skeleton";
import { FadeIn } from "@/components/fade-in";
import { WeekActivity } from "@/components/week-activity";
import { Icon, icons } from "@/components/icon";
import { openSession } from "@/lib/open-session";
import { confirmDiscard } from "@/lib/confirm-discard";
import { formatWhen, formatWorkoutLength, workoutStatusLabel } from "@/lib/format";
import {
  getNextSession,
  listPendingRecommendations,
  listRecentWorkoutLogs,
  listWeekActivity,
  loadActiveSession,
  type WeekDayActivity,
} from "@/db/repositories";
import type { ActiveSetState } from "@/domain/session/runtime";
import { colors, radius, shadows, spacing } from "@/theme";

export default function HomeScreen() {
  const [ready, setReady] = useState(false);
  const [next, setNext] = useState<Awaited<ReturnType<typeof getNextSession>>>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [recent, setRecent] = useState<
    Awaited<ReturnType<typeof listRecentWorkoutLogs>>
  >([]);
  const [resumable, setResumable] = useState<ActiveSetState | null>(null);
  const [week, setWeek] = useState<WeekDayActivity[]>([]);

  const reload = useCallback(async () => {
    const [n, recs, logs, active, activity] = await Promise.all([
      getNextSession(),
      listPendingRecommendations(),
      listRecentWorkoutLogs(5),
      loadActiveSession<ActiveSetState>(),
      listWeekActivity(),
    ]);
    setNext(n);
    setPendingCount(recs.length);
    setRecent(logs);
    setResumable(active && active.phase !== "done" ? active : null);
    setWeek(activity);
    setReady(true);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return (
    <Screen safeTop>
      {!ready ? (
        <SkeletonRows count={4} />
      ) : (
        <FadeIn>
          <Stack gap="lg">
            {resumable ? (
              <View style={[styles.hero, shadows.md]}>
                <Stack gap="sm">
                  <Stack horizontal gap="xs">
                    <Icon name={icons.inProgress} size={16} color={colors.warning} />
                    <Text variant="label">Session in progress</Text>
                  </Stack>
                  <Text variant="title" numberOfLines={2}>
                    {resumable.exercises[resumable.exerciseIndex]?.exercise_name ??
                      "Pick up where you left off"}
                  </Text>
                  <Text variant="bodySecondary">
                    Set {resumable.setIndex + 1} · exercise{" "}
                    {resumable.exerciseIndex + 1}/
                    {resumable.exercises.length}
                  </Text>
                  <Button
                    label="Resume"
                    onPress={() => router.push("/(app)/session")}
                  />
                  <Button
                    label="Discard"
                    variant="secondary"
                    onPress={() => confirmDiscard(resumable, () => void reload())}
                  />
                </Stack>
              </View>
            ) : next ? (
              <View style={[styles.hero, shadows.md]}>
                <Stack gap="sm">
                  <Text variant="label">Next up</Text>
                  <Text variant="title" numberOfLines={2}>
                    {next.name}
                  </Text>
                  <Text variant="bodySecondary">{next.program_name}</Text>
                  <Button
                    label="Start session"
                    onPress={() => {
                      void openSession(next.id, next.program_id);
                    }}
                  />
                </Stack>
              </View>
            ) : (
              <EmptyState
                icon={icons.program}
                title="No session ready"
                body="Create a program with at least one exercise to start training."
                actionLabel="Go to Programs"
                onAction={() => router.push("/(app)/(tabs)/programs")}
              />
            )}

            {week.length > 0 ? (
              <Stack gap="sm">
                <SectionHeader title="This week" />
                <View style={styles.weekCard}>
                  <WeekActivity days={week} />
                </View>
              </Stack>
            ) : null}

            {pendingCount > 0 ? (
              <ListGroup>
                <ListRow
                  title="Suggestions ready"
                  subtitle="Review before you change a target"
                  leading={
                    <Icon name={icons.sparkles} size={18} color={colors.primary} />
                  }
                  right={<Badge label={pendingCount} />}
                  onPress={() => router.push("/(app)/(tabs)/progress")}
                  last
                />
              </ListGroup>
            ) : null}

            <ListGroup>
              <ListRow
                title="Start a session"
                subtitle="Pick any session, not just the next one"
                leading={
                  <Icon name={icons.calendar} size={18} color={colors.primary} />
                }
                onPress={() => router.push("/(app)/calendar")}
                last
              />
            </ListGroup>

            <Stack gap="sm">
              <SectionHeader title="Recent" />
              {recent.length === 0 ? (
                <EmptyState
                  icon={icons.clock}
                  title="No workouts yet"
                  body="Your recent sessions will show up here after you train."
                />
              ) : (
                <ListGroup>
                  {recent.map((log, index) => (
                    <ListRow
                      key={log.id}
                      title={log.session_name ?? "Workout"}
                      subtitle={`${workoutStatusLabel(log.status)} · ${formatWhen(log.started_at)}`}
                      leading={
                        <Icon
                          name={
                            log.status === "completed"
                              ? icons.completed
                              : log.status === "interrupted"
                                ? icons.interrupted
                                : icons.inProgress
                          }
                          size={18}
                          color={
                            log.status === "completed"
                              ? colors.primary
                              : log.status === "interrupted"
                                ? colors.warning
                                : colors.textMuted
                          }
                        />
                      }
                      right={formatWorkoutLength(
                        log.started_at,
                        log.completed_at,
                      )}
                      showChevron={false}
                      last={index === recent.length - 1}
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

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.xl,
    borderCurve: "continuous",
    padding: spacing.lg,
  },
  weekCard: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.lg,
    borderCurve: "continuous",
    padding: spacing.md,
  },
});
