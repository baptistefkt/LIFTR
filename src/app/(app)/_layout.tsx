import { Redirect, Stack } from "expo-router";
import { useConvexAuth } from "convex/react";
import { Screen } from "@/components/screen";
import { SkeletonRows } from "@/components/skeleton";
import { colors } from "@/theme";

export default function AppLayout() {
  const { isLoading, isAuthenticated } = useConvexAuth();

  if (isLoading) {
    return (
      <Screen>
        <SkeletonRows count={3} />
      </Screen>
    );
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="calendar" options={{ title: "Start a session" }} />
      <Stack.Screen
        name="session"
        options={{
          title: "Session",
          presentation: "fullScreenModal",
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="pre-start"
        options={{ title: "Suggestions", presentation: "modal" }}
      />
      <Stack.Screen name="program/[id]" options={{ title: "Program" }} />
      <Stack.Screen name="session-edit/[id]" options={{ title: "Edit session" }} />
    </Stack>
  );
}
