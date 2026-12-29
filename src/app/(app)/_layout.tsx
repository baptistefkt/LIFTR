import { Redirect, Stack, usePathname } from "expo-router";
import { ImmersiveSessionChrome } from "@/components/immersive-session-chrome";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Screen } from "@/components/screen";
import { SkeletonRows } from "@/components/skeleton";
import { needsOnboarding, ONBOARDING_HREF } from "@/lib/onboarding-gate";
import { useHydrateAthleteProfileCache } from "@/hooks/use-hydrate-athlete-profile-cache";
import { stackScreenOptions } from "@/theme/navigation";
import { useColors } from "@/providers/theme-provider";
import { useT } from "@/providers/i18n-provider";
import { useLaunch } from "@/providers/launch-provider";

export default function AppLayout() {
  const t = useT();
  const colors = useColors();
  const pathname = usePathname();
  const inSession =
    pathname === "/session" || pathname.endsWith("/session");
  const { isLaunching } = useLaunch();
  const { isLoading, isAuthenticated } = useConvexAuth();
  const profile = useQuery(
    api.athleteProfiles.mine,
    isAuthenticated ? {} : "skip",
  );
  useHydrateAthleteProfileCache(profile);

  if (isLoading || (isAuthenticated && profile === undefined)) {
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

  if (needsOnboarding(profile?.onboardingStatus)) {
    return <Redirect href={ONBOARDING_HREF} />;
  }

  return (
    <>
      {inSession ? <ImmersiveSessionChrome /> : null}
      <Stack screenOptions={stackScreenOptions(colors)}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="calendar"
          options={{ title: t("nav.chooseSession") }}
        />
        <Stack.Screen
          name="session"
          options={{
            title: t("nav.session"),
            presentation: "fullScreenModal",
            headerShown: false,
            gestureEnabled: false,
            // iOS equivalent of immersive chrome: fade the home indicator until
            // the user swipes. Android hiding is handled by ImmersiveSessionChrome.
            autoHideHomeIndicator: true,
          }}
        />
        <Stack.Screen
          name="pre-start"
          options={{ title: t("nav.suggestions"), presentation: "modal" }}
        />
        <Stack.Screen name="program/[id]" options={{ title: "" }} />
        <Stack.Screen name="session-edit/[id]" options={{ title: "" }} />
        <Stack.Screen
          name="exercise-library"
          options={{ title: t("nav.addExercise") }}
        />
        <Stack.Screen name="training-profile" options={{ headerShown: false }} />
        <Stack.Screen
          name="achievements"
          options={{ title: t("nav.achievements") }}
        />
        <Stack.Screen
          name="app-settings"
          options={{ title: t("nav.appSettings") }}
        />
      </Stack>
    </>
  );
}
