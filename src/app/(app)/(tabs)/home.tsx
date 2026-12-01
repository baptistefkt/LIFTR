import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { ListGroup } from "@/components/list-row";
import { SectionHeader } from "@/components/section-header";
import { Pill } from "@/components/pill";
import { IconWell } from "@/components/icon-well";
import { Icon, icons } from "@/components/icon";
import { EmptyState } from "@/components/empty-state";
import { SkeletonRows } from "@/components/skeleton";
import { FadeIn } from "@/components/fade-in";
import { WeekActivity } from "@/components/week-activity";
import { WorkoutLogRow } from "@/components/workout-log-row";
import { openSession } from "@/lib/open-session";
import {
  confirmDeleteSession,
  confirmUnfinishedSession,
} from "@/lib/confirm-discard";
import { formatToday, greeting } from "@/lib/format";
import {
  countPendingRecommendations,
  getNextSession,
  listRecentWorkoutLogs,
  listWeekActivity,
  listWorkoutExercises,
  loadActiveSession,
  type WeekDayActivity,
} from "@/db/repositories";
import type { ActiveSetState } from "@/domain/session/runtime";
import { radius, sectionGap, spacing } from "@/theme";

const RECENT_COUNT = 3;

export default function HomeScreen() {
  const [ready, setReady] = useState(false);
  const [next, setNext] = useState<Awaited<ReturnType<typeof getNextSession>>>(null);
  const [nextCount, setNextCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [recent, setRecent] = useState<
    Awaited<ReturnType<typeof listRecentWorkoutLogs>>
  >([]);
  const [resumable, setResumable] = useState<ActiveSetState | null>(null);
  const [week, setWeek] = useState<WeekDayActivity[]>([]);

  const reload = useCallback(async () => {
    const [n, pending, logs, active, activity] = await Promise.all([
      getNextSession(),
      countPendingRecommendations(),
      listRecentWorkoutLogs(RECENT_COUNT),
      loadActiveSession<ActiveSetState>(),
      listWeekActivity(),
    ]);
    setNext(n);
    setNextCount(n ? (await listWorkoutExercises(n.id)).length : 0);
    setPendingCount(pending);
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
    <Screen safeTop style={styles.content}>
      <ScreenHeader eyebrow={formatToday()} title={greeting()} />
      {!ready ? (
        <SkeletonRows count={4} />
      ) : (
        <FadeIn>
          <Stack style={styles.sections}>
            {week.length > 0 ? (
              <Card>
                <WeekActivity days={week} />
              </Card>
            ) : null}

            {resumable ? (
              <Card tone="raised" style={styles.hero}>
                <Stack gap="md">
                  <View style={styles.heroTop}>
                    <Pill label="In progress" tone="warning" icon={icons.timer} />
                  </View>
                  <Stack gap="xxs">
                    <Text variant="headline" numberOfLines={2}>
                      {resumable.exercises[resumable.exerciseIndex]
                        ?.exercise_name ?? "Pick up where you left off"}
                    </Text>
                    <Text variant="bodySecondary" tabular>
                      Set {resumable.setIndex + 1} · exercise{" "}
                      {resumable.exerciseIndex + 1} of {resumable.exercises.length}
                    </Text>
                  </Stack>
                  <Stack gap="xxs">
                    <Button
                      size="lg"
                      label="Resume"
                      icon={icons.play}
                      onPress={() => router.push("/(app)/session")}
                    />
                    <Button
                      label="Delete session"
                      variant="tertiary"
                      size="sm"
                      onPress={() =>
                        confirmDeleteSession(resumable, () => void reload())
                      }
                    />
                  </Stack>
                </Stack>
              </Card>
            ) : next ? (
              <Card tone="raised" style={styles.hero}>
                <Stack gap="md">
                  <Stack gap="xxs">
                    <Text variant="eyebrow">Next up</Text>
                    <Text variant="headline" numberOfLines={2}>
                      {next.name}
                    </Text>
                    <Text variant="bodySecondary" numberOfLines={1}>
                      {next.program_name}
                      {nextCount > 0
                        ? ` · ${nextCount} exercise${nextCount === 1 ? "" : "s"}`
                        : ""}
                    </Text>
                  </Stack>
                  <Stack gap="md">
                    <Button
                      size="lg"
                      label="Start session"
                      icon={icons.play}
                      onPress={() => {
                        void openSession(next.id, next.program_id);
                      }}
                    />
                    <Button
                      label="Choose another session"
                      variant="tertiary"
                      size="sm"
                      onPress={() => router.push("/(app)/calendar")}
                    />
                  </Stack>
                </Stack>
              </Card>
            ) : (
              <Card>
                <EmptyState
                  icon={icons.program}
                  title="Build your first program"
                  body="Add a program with at least one exercise and it will be ready to start here."
                  actionLabel="Create a program"
                  onAction={() => router.push("/(app)/(tabs)/programs")}
                />
              </Card>
            )}

            {pendingCount > 0 ? (
              <Card
                tone="accent"
                onPress={() => router.push("/(app)/(tabs)/progress")}
                accessibilityLabel={`${pendingCount} suggestions ready`}
              >
                <View style={styles.callout}>
                  <IconWell icon={icons.sparkles} tone="accent" />
                  <View style={styles.flex}>
                    <Text>
                      {pendingCount} suggestion{pendingCount === 1 ? "" : "s"} ready
                    </Text>
                    <Text variant="caption">
                      Review before you change a target
                    </Text>
                  </View>
                  <Icon name={icons.chevronRight} size={14} tone="muted" />
                </View>
              </Card>
            ) : null}

            <Stack gap="sm">
              <SectionHeader
                title="Recent"
                actionLabel={recent.length > 0 ? "See all" : undefined}
                onAction={() =>
                  router.push({
                    pathname: "/(app)/(tabs)/progress",
                    params: { tab: "history" },
                  })
                }
              />
              {recent.length === 0 ? (
                <Card>
                  <Text variant="bodySecondary">
                    Your sessions will show up here after you train.
                  </Text>
                </Card>
              ) : (
                <ListGroup>
                  {recent.map((log, index) => (
                    <WorkoutLogRow
                      key={log.id}
                      log={log}
                      last={index === recent.length - 1}
                      onPressUnfinished={
                        log.status === "in_progress" && resumable
                          ? () =>
                              confirmUnfinishedSession(resumable, {
                                onResume: () =>
                                  router.push("/(app)/session"),
                                onDeleted: () => void reload(),
                              })
                          : undefined
                      }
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
  content: {
    gap: spacing.lg,
  },
  flex: {
    flex: 1,
    gap: 2,
  },
  sections: {
    gap: sectionGap,
  },
  hero: {
    padding: spacing.lg,
    borderRadius: radius.xl,
  },
  heroTop: {
    flexDirection: "row",
  },
  callout: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
});
