import { Redirect } from "expo-router";
import { useConvexAuth } from "convex/react";
import { Screen } from "@/components/screen";
import { SkeletonRows } from "@/components/skeleton";

export default function Index() {
  const { isLoading, isAuthenticated } = useConvexAuth();

  if (isLoading) {
    return (
      <Screen>
        <SkeletonRows count={3} />
      </Screen>
    );
  }

  if (isAuthenticated) {
    return <Redirect href="/(app)/(tabs)/home" />;
  }

  return <Redirect href="/(auth)/sign-in" />;
}
