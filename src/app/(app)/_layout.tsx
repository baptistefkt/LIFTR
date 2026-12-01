import { Redirect, Stack } from "expo-router";
import { useConvexAuth } from "convex/react";
import { Screen } from "@/components/screen";
import { SkeletonRows } from "@/components/skeleton";
import { stackScreenOptions } from "@/theme/navigation";

export default function AppLayout() {
  const { isLoading, isAuthenticated } = useConvexAuth();

  if (isLoading) {
    return (
      <Screen safe>
        <SkeletonRows count={3} />
      </Screen>
    );
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="calendar" options={{ title: "Choose a session" }} />
      <Stack.Screen
        name="session"
        options={{
          title: "Session",
          presentation: "fullScreenModal",
          headerShown: false,
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="pre-start"
        options={{ title: "Suggestions", presentation: "modal" }}
      />
      <Stack.Screen name="program/[id]" options={{ title: "" }} />
      <Stack.Screen name="session-edit/[id]" options={{ title: "" }} />
      <Stack.Screen
        name="exercise-library"
        options={{ title: "Add exercise" }}
      />
    </Stack>
  );
}
