import { Stack } from "expo-router";
import { stackScreenOptions } from "@/theme/navigation";

export default function TrainingProfileLayout() {
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: "Training profile" }} />
      <Stack.Screen name="[section]" options={{ title: "" }} />
    </Stack>
  );
}
