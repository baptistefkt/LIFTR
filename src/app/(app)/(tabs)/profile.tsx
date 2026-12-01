import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { useAuthActions } from "@convex-dev/auth/react";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Button } from "@/components/button";
import { ListGroup, ListRow } from "@/components/list-row";
import { getSyncQueueCount } from "@/domain/sync/queue";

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

  return (
    <Screen>
      <Stack gap="lg">
        <ListGroup>
          <ListRow
            title="Account"
            subtitle={
              user === undefined ? "Loading…" : (user?.email ?? "Signed in")
            }
          />
          <ListRow
            title="Language"
            subtitle={user?.locale === "fr" ? "Français" : "English"}
          />
          <ListRow
            title="Units"
            subtitle={user?.units === "imperial" ? "Pounds" : "Kilograms"}
          />
          <ListRow
            title="Waiting to sync"
            subtitle={queueCount === 0 ? "Up to date" : "Saved on this phone"}
            right={String(queueCount)}
            last
          />
        </ListGroup>

        <Button
          label="Sign out"
          variant="secondary"
          onPress={async () => {
            await signOut();
          }}
        />
      </Stack>
    </Screen>
  );
}
