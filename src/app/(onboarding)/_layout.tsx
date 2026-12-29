import { Redirect, Stack } from "expo-router";
import { useConvexAuth } from "convex/react";
import { Screen } from "@/components/screen";
import { SkeletonRows } from "@/components/skeleton";
import { useColors } from "@/providers/theme-provider";
import { useLaunch } from "@/providers/launch-provider";
import { stackScreenOptions } from "@/theme/navigation";

export default function OnboardingLayout() {
  const colors = useColors();
  const { isLaunching } = useLaunch();
  const { isLoading, isAuthenticated } = useConvexAuth();

  if (isLoading) {
    if (isLaunching) return null;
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
    <Stack screenOptions={{ ...stackScreenOptions(colors), headerShown: false }}>
      <Stack.Screen name="index" />
    </Stack>
  );
}
