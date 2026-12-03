import { Redirect, Stack } from "expo-router";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Screen } from "@/components/screen";
import { SkeletonRows } from "@/components/skeleton";
import { needsOnboarding, ONBOARDING_HREF } from "@/lib/onboarding-gate";
import { stackScreenOptions } from "@/theme/navigation";

export default function AppLayout() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const profile = useQuery(
    api.athleteProfiles.mine,
    isAuthenticated ? {} : "skip",
  );

  if (isLoading || (isAuthenticated && profile === undefined)) {
    return (
      <Screen safe>
        <SkeletonRows count={3} />
      </Screen>
    );
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  if (needsOnboarding(profile?.onboardingStatus)) {
    return <Redirect href={ONBOARDING_HREF} />;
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
      <Stack.Screen name="training-profile" options={{ headerShown: false }} />
      <Stack.Screen name="app-settings" options={{ title: "App settings" }} />
    </Stack>
  );
}
