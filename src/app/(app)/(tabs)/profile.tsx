import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import Constants from "expo-constants";
import { router, useFocusEffect, type Href } from "expo-router";
import { useAuthActions } from "@convex-dev/auth/react";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { ListGroup, ListRow } from "@/components/list-row";
import { icons } from "@/components/icon";
import { showDialog } from "@/lib/dialog";
import { getSyncQueueCount } from "@/domain/sync/queue";
import {
  goalLabel,
  hasTrainingProfileData,
  levelLabel,
} from "@/domain/athlete-profile";
import { colors, radius, sectionGap, spacing, typography } from "@/theme";

export default function ProfileScreen() {
  const user = useQuery(api.users.currentUser);
  const profile = useQuery(api.athleteProfiles.mine);
  const { signOut } = useAuthActions();
  const [queueCount, setQueueCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      getSyncQueueCount().then((count) => {
        if (alive) setQueueCount(count);
      });
      return () => {
        alive = false;
      };
    }, []),
  );

  const email = user?.email ?? null;
  const initial = (email ?? "L").trim().charAt(0).toUpperCase();
  const synced = queueCount === 0;
  const hasData = hasTrainingProfileData(profile);

  const trainingSubtitle = (() => {
    if (!hasData || !profile) return "Goals, experience, and availability";
    const parts: string[] = [];
    if (profile.level) parts.push(levelLabel(profile.level));
    if (profile.primaryGoal) parts.push(goalLabel(profile.primaryGoal));
    return parts.length > 0 ? parts.join(" · ") : "Tap to review or edit";
  })();

  const confirmSignOut = () => {
    showDialog({
      title: "Sign out?",
      message:
        queueCount > 0
          ? "Some changes are still waiting to sync. They stay on this phone and sync after you sign back in."
          : "You can sign back in any time.",
      icon: icons.signOut,
      actions: [
        {
          label: "Sign out",
          variant: "destructive",
          onPress: () => {
            void signOut();
          },
        },
        { label: "Cancel", variant: "tertiary" },
      ],
    });
  };

  return (
    <Screen safeTop>
      <ScreenHeader title="Profile" />
      <Stack style={styles.sections}>
        <Card>
          <View style={styles.identity}>
            <View style={styles.avatar}>
              <Text style={styles.initial}>{initial}</Text>
            </View>
            <View style={styles.identityCopy}>
              <Text variant="heading" numberOfLines={1}>
                {user === undefined ? "Loading…" : (email ?? "Signed in")}
              </Text>
              <Text variant="caption">Account</Text>
            </View>
          </View>
        </Card>

        <ListGroup>
          <ListRow
            title="Training profile"
            subtitle={trainingSubtitle}
            icon={icons.dumbbell}
            onPress={() =>
              router.push("/(app)/training-profile" as Href)
            }
          />
          <ListRow
            title="App settings"
            subtitle="Sounds, haptics, language, and units"
            icon={icons.globe}
            onPress={() => router.push("/(app)/app-settings" as Href)}
            last
          />
        </ListGroup>

        <Stack gap="xs">
          <Text variant="eyebrow">Sync</Text>
          <ListGroup>
            <ListRow
              title={synced ? "Up to date" : "Waiting to sync"}
              subtitle={
                synced
                  ? "Your training syncs across devices"
                  : `${queueCount} change${queueCount === 1 ? "" : "s"} saved on this phone`
              }
              icon={synced ? icons.cloudDone : icons.cloud}
              iconTone={synced ? "accent" : "warning"}
              showChevron={false}
              last
            />
          </ListGroup>
        </Stack>

        <Stack gap="sm" style={styles.footer}>
          <Button
            label="Sign out"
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

const styles = StyleSheet.create({
  sections: {
    gap: sectionGap - spacing.sm,
  },
  identity: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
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
    alignItems: "center",
  },
  version: {
    textAlign: "center",
  },
});
