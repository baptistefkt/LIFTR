import { Stack } from "expo-router";
import { useColors } from "@/providers/theme-provider";
import { stackScreenOptions } from "@/theme/navigation";

export default function AuthLayout() {
  const colors = useColors();
  return (
    <Stack screenOptions={{ ...stackScreenOptions(colors), headerShown: false }}>
      <Stack.Screen name="sign-in" />
      <Stack.Screen name="sign-up" />
      <Stack.Screen name="check-email" />
    </Stack>
  );
}
