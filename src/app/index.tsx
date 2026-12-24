import { Redirect } from "expo-router";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Screen } from "@/components/screen";
import { SkeletonRows } from "@/components/skeleton";
import { postAuthHref } from "@/lib/onboarding-gate";

export default function Index() {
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

  if (isAuthenticated) {
    return <Redirect href={postAuthHref(profile?.onboardingStatus)} />;
  }

  return <Redirect href="/(auth)/sign-in" />;
}
