import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Card } from "@/components/card";
import { ListGroup } from "@/components/list-row";
import { SectionHeader } from "@/components/section-header";
import { IconWell } from "@/components/icon-well";
import { Icon, icons } from "@/components/icon";
import { SkeletonRows } from "@/components/skeleton";
import { FadeIn } from "@/components/fade-in";
import { WeekActivity } from "@/components/week-activity";
import { WeeklyGoal } from "@/components/weekly-goal";
import { WorkoutLogRow } from "@/components/workout-log-row";
import { HomeHeroPager } from "@/components/home-hero-pager";
import {
  confirmUnfinishedSession,
} from "@/lib/confirm-discard";
import { formatToday, greeting } from "@/lib/format";
import {
  countPendingRecommendations,
  listHomeHeroStack,
  listRecentWorkoutLogs,
  listWeekActivity,
  loadActiveSession,
  getProgressSnapshot,
  type ProgressSnapshot,
  type HomeHeroCard,
  type WeekDayActivity,
} from "@/db/repositories";
import type { ActiveSetState } from "@/domain/session/runtime";
import { sectionGap, spacing } from "@/theme";
import { useT } from "@/providers/i18n-provider";

const RECENT_COUNT = 3;

export default function HomeScreen() {
  const t = useT();
  const [ready, setReady] = useState(false);
  const [hero, setHero] = useState<HomeHeroCard[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [recent, setRecent] = useState<
    Awaited<ReturnType<typeof listRecentWorkoutLogs>>
  >([]);
  const [resumable, setResumable] = useState<ActiveSetState | null>(null);
  const [week, setWeek] = useState<WeekDayActivity[]>([]);
  const [snapshot, setSnapshot] = useState<ProgressSnapshot | null>(null);

  const reload = useCallback(async () => {
    const [stack, pending, logs, active, activity, progress] =
      await Promise.all([
        listHomeHeroStack(),
        countPendingRecommendations(),
        listRecentWorkoutLogs(RECENT_COUNT),
        loadActiveSession<ActiveSetState>(),
        listWeekActivity(),
        getProgressSnapshot(),
      ]);
    setSnapshot(progress);
    setHero(stack);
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
            <HomeHeroPager cards={hero} onChanged={() => void reload()} />

            {pendingCount > 0 ? (
              <Card
                tone="accent"
                onPress={() => router.push("/(app)/(tabs)/progress")}
                accessibilityLabel={t("home.suggestionsReady", {
                  count: pendingCount,
                })}
              >
                <View style={styles.callout}>
                  <IconWell icon={icons.sparkles} tone="accent" />
                  <View style={styles.flex}>
                    <Text>
                      {t("home.suggestionsReady", { count: pendingCount })}
                    </Text>
                    <Text variant="caption">
                      {t("home.suggestionsCaption")}
                    </Text>
                  </View>
                  <Icon name={icons.chevronRight} size={14} tone="muted" />
                </View>
              </Card>
            ) : null}

            {week.length > 0 ? (
              <Stack gap="sm">
                <SectionHeader title={t("home.last7Days")} />
                <Card>
                  <Stack gap="md">
                    {snapshot ? (
                      <WeeklyGoal
                        done={snapshot.sessionsThisWeek}
                        goal={snapshot.weeklyGoal}
                        streakWeeks={snapshot.streakWeeks}
                        freezeBanked={snapshot.freezeBanked}
                        comeback={snapshot.comeback}
                      />
                    ) : null}
                    <WeekActivity days={week} />
                  </Stack>
                </Card>
              </Stack>
            ) : null}

            <Stack gap="sm">
              <SectionHeader
                title={t("home.recent")}
                actionLabel={
                  recent.length > 0 ? t("common.seeAll") : undefined
                }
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
                    {t("home.recentEmpty")}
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
  callout: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
});
