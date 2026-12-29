import { Redirect } from "expo-router";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { postAuthHref } from "@/lib/onboarding-gate";

export default function Index() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const profile = useQuery(
    api.athleteProfiles.mine,
    isAuthenticated ? {} : "skip",
  );
  const user = useQuery(
    api.users.currentUser,
    isAuthenticated ? {} : "skip",
  );

  if (
    isLoading ||
    (isAuthenticated && (profile === undefined || user === undefined))
  ) {
    return null;
  }

  if (isAuthenticated) {
    return <Redirect href={postAuthHref(profile?.onboardingStatus)} />;
  }

  return <Redirect href="/(auth)/sign-in" />;
}
