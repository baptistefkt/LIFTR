import { Redirect } from "expo-router";
import { useConvexAuth } from "convex/react";
import { Screen } from "@/components/screen";
import { Text } from "@/components/text";

export default function Index() {
  const { isLoading, isAuthenticated } = useConvexAuth();

  if (isLoading) {
    return (
      <Screen>
        <Text>Checking session…</Text>
      </Screen>
    );
  }

  if (isAuthenticated) {
    return <Redirect href="/(app)/(tabs)/home" />;
  }

  return <Redirect href="/(auth)/sign-in" />;
}
