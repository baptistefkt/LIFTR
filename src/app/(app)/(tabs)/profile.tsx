import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useAuthActions } from "@convex-dev/auth/react";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { ListGroup, ListRow } from "@/components/list-row";
import { Icon, icons } from "@/components/icon";
import { getSyncQueueCount } from "@/domain/sync/queue";
import { colors, radius, spacing } from "@/theme";

export default function ProfileScreen() {
  const user = useQuery(api.users.currentUser);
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

  const email =
    user === undefined ? "Loading…" : (user?.email ?? "Signed in");

  return (
    <Screen safeTop>
      <Stack gap="lg">
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Icon name={icons.person} size={28} color={colors.primary} />
          </View>
          <Stack gap="xxs" style={styles.headerCopy}>
            <Text variant="title">Account</Text>
            <Text variant="bodySecondary" numberOfLines={1}>
              {email}
            </Text>
          </Stack>
        </View>

        <Stack gap="xs">
          <Text variant="caption">Preferences</Text>
          <ListGroup>
            <ListRow
              title="Language"
              subtitle="Display only for now"
              right={user?.locale === "fr" ? "Français" : "English"}
              showChevron={false}
            />
            <ListRow
              title="Units"
              subtitle="Display only for now"
              right={user?.units === "imperial" ? "Pounds" : "Kilograms"}
              showChevron={false}
              last
            />
          </ListGroup>
        </Stack>

        <Stack gap="xs">
          <Text variant="caption">Sync</Text>
          <ListGroup>
            <ListRow
              title="Waiting to sync"
              subtitle={
                queueCount === 0 ? "Up to date on this phone" : "Saved on this phone"
              }
              leading={
                <Icon
                  name={queueCount === 0 ? icons.checkmark : icons.cloud}
                  size={18}
                  color={queueCount === 0 ? colors.primary : colors.warning}
                />
              }
              right={String(queueCount)}
              showChevron={false}
              last
            />
          </ListGroup>
        </Stack>

        <Button
          label="Sign out"
          variant="danger"
          onPress={async () => {
            await signOut();
          }}
        />
      </Stack>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.xl,
    borderCurve: "continuous",
    padding: spacing.lg,
  },
  avatar: {
    width: spacing.xxxl + spacing.sm,
    height: spacing.xxxl + spacing.sm,
    borderRadius: spacing.xxxl,
    backgroundColor: colors.bgMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
  },
});
