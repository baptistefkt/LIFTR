import { useCallback, useState } from "react";
import type { ColorTokens } from "@/providers/theme-provider";
import { StyleSheet, View } from "react-native";
import Constants from "expo-constants";
import { router, useFocusEffect, type Href } from "expo-router";
import { useAuthActions } from "@convex-dev/auth/react";
import { useConvex, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { ListGroup, ListRow } from "@/components/list-row";
import { icons } from "@/components/icon";
import { LevelBar } from "@/components/progression-section";
import { BADGES } from "@/domain/gamification/achievements";
import {
  evaluateAndUnlockAchievements,
  getGamificationSummary,
  type GamificationSummary,
} from "@/db/achievements";
import { showDialog } from "@/lib/dialog";
import { showToast } from "@/lib/toast";
import {
  flushSyncQueue,
  getSyncStatus,
  type SyncStatus,
} from "@/domain/sync/queue";
import { hasTrainingProfileData } from "@/domain/athlete-profile";
import { useThemedStyles, radius, sectionGap, spacing, typography } from "@/theme";
import { useT } from "@/providers/i18n-provider";

const EMPTY_SYNC: SyncStatus = {
  pendingCount: 0,
  failedCount: 0,
  lastError: null,
};

export default function ProfileScreen() {
  const styles = useThemedStyles(createStyles);
  const t = useT();
  const client = useConvex();
  const user = useQuery(api.users.currentUser);
  const profile = useQuery(api.athleteProfiles.mine);
  const { signOut } = useAuthActions();
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(EMPTY_SYNC);
  const [syncing, setSyncing] = useState(false);
  const [summary, setSummary] = useState<GamificationSummary | null>(null);

  const refreshSync = useCallback(async () => {
    const next = await getSyncStatus();
    setSyncStatus(next);
    return next;
  }, []);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      // Catch up badges for history logged before achievements existed.
      void evaluateAndUnlockAchievements()
        .then(() => getGamificationSummary())
        .then((next) => {
          if (alive) setSummary(next);
        })
        .catch(() => {});
      void refreshSync().then((status) => {
        if (!alive) return;
        setSyncStatus(status);
      });
      return () => {
        alive = false;
      };
    }, [refreshSync]),
  );

  const email = user?.email ?? null;
  const initial = (email ?? "L").trim().charAt(0).toUpperCase();
  const queueCount = syncStatus.pendingCount;
  const synced = queueCount === 0;
  const hasFailures = syncStatus.failedCount > 0;
  const hasData = hasTrainingProfileData(profile);

  const trainingSubtitle = (() => {
    if (!hasData || !profile) return t("profile.trainingSubtitleEmpty");
    const parts: string[] = [];
    if (profile.level) parts.push(t(`athleteProfile.level.${profile.level}`));
    if (profile.primaryGoal) {
      parts.push(t(`athleteProfile.goal.${profile.primaryGoal}`));
    }
    return parts.length > 0
      ? parts.join(" · ")
      : t("profile.trainingSubtitleReview");
  })();

  const syncTitle = synced
    ? t("profile.syncUpToDate")
    : hasFailures
      ? t("profile.syncFailed")
      : t("profile.syncWaiting");

  const syncSubtitle = (() => {
    if (synced) return t("profile.syncSubtitleOk");
    if (hasFailures && syncStatus.lastError) {
      const truncated =
        syncStatus.lastError.length > 80
          ? `${syncStatus.lastError.slice(0, 77)}…`
          : syncStatus.lastError;
      return t("profile.syncSubtitleFailed", { error: truncated });
    }
    return t("profile.syncSubtitlePending", { count: queueCount });
  })();

  const retrySync = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      await flushSyncQueue(client);
      const next = await refreshSync();
      if (next.pendingCount === 0) {
        showToast({
          message: t("profile.syncRetryOk"),
          tone: "accent",
        });
      } else if (next.failedCount > 0) {
        showToast({
          message: t("profile.syncRetryFailed"),
          tone: "warning",
        });
      } else {
        showToast({ message: t("profile.syncRetryPending") });
      }
    } catch {
      await refreshSync();
      showToast({
        message: t("profile.syncRetryFailed"),
        tone: "danger",
      });
    } finally {
      setSyncing(false);
    }
  };

  const confirmSignOut = () => {
    showDialog({
      title: t("profile.signOutConfirmTitle"),
      message:
        queueCount > 0
          ? t("profile.signOutConfirmPending")
          : t("profile.signOutConfirmOk"),
      icon: icons.signOut,
      actions: [
        {
          label: t("profile.signOut"),
          variant: "destructive",
          onPress: () => {
            void signOut();
          },
        },
        { label: t("common.cancel"), variant: "tertiary" },
      ],
    });
  };

  return (
    <Screen safeTop>
      <ScreenHeader title={t("profile.title")} />
      <Stack style={styles.sections}>
        <Card style={styles.identityCard}>
          <Stack gap="md">
            <View style={styles.identity}>
              <View style={styles.avatar}>
                <Text style={styles.initial}>{initial}</Text>
              </View>
              <View style={styles.identityCopy}>
                <Text variant="heading" numberOfLines={1}>
                  {user === undefined
                    ? t("common.loading")
                    : (email ?? t("profile.signedIn"))}
                </Text>
                <Text variant="caption">{t("profile.account")}</Text>
              </View>
            </View>
            {summary ? <LevelBar level={summary.level} /> : null}
          </Stack>
        </Card>

        <ListGroup>
          <ListRow
            title={t("gamification.achievementsRow")}
            subtitle={
              summary
                ? t("gamification.achievementsSubtitle", {
                    done: summary.unlocked.length,
                    total: BADGES.length,
                  })
                : undefined
            }
            icon={icons.trophy}
            iconTone="accent"
            onPress={() => router.push("/(app)/achievements" as Href)}
          />
          <ListRow
            title={t("profile.trainingProfile")}
            subtitle={trainingSubtitle}
            icon={icons.dumbbell}
            iconTone={hasData ? "accent" : "neutral"}
            onPress={() => router.push("/(app)/training-profile" as Href)}
          />
          <ListRow
            title={t("profile.appSettings")}
            subtitle={t("profile.appSettingsSubtitle")}
            icon={icons.globe}
            onPress={() => router.push("/(app)/app-settings" as Href)}
            last
          />
        </ListGroup>

        <Stack gap="xs">
          <Text variant="eyebrow">{t("profile.sync")}</Text>
          <ListGroup>
            <ListRow
              title={syncTitle}
              subtitle={syncSubtitle}
              icon={synced ? icons.cloudDone : icons.cloud}
              iconTone={synced ? "accent" : hasFailures ? "warning" : "warning"}
              showChevron={!synced}
              onPress={synced ? undefined : () => void retrySync()}
              last
            />
          </ListGroup>
        </Stack>

        <Stack gap="sm" style={styles.footer}>
          <Button
            label={t("profile.signOut")}
            variant="destructive"
            icon={icons.signOut}
            onPress={confirmSignOut}
          />
          <Text variant="caption" style={styles.version}>
            LIFTR {Constants.expoConfig?.version ?? ""}
          </Text>
        </Stack>
      </Stack>
    </Screen>
  );
}

function createStyles(colors: ColorTokens) {
  return {
  sections: {
    gap: sectionGap - spacing.sm,
  },
  identityCard: {
    borderColor: colors.accentBorder,
  },
  identity: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.accentSoft,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.accentBorder,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  initial: {
    color: colors.accent,
    fontFamily: typography.family.extrabold,
    fontSize: typography.size.title,
  },
  identityCopy: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  footer: {
    alignItems: "center" as const,
  },
  version: {
    textAlign: "center" as const,
  },
};
}