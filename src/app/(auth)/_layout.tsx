import { Stack } from "expo-router";
import { stackScreenOptions } from "@/theme/navigation";

export default function AuthLayout() {
  return (
    <Stack screenOptions={{ ...stackScreenOptions, headerShown: false }}>
      <Stack.Screen name="sign-in" />
      <Stack.Screen name="sign-up" />
      <Stack.Screen name="check-email" />
    </Stack>
  );
}
