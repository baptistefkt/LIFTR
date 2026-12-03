import { Stack } from "expo-router";
import { useT } from "@/providers/i18n-provider";
import { stackScreenOptions } from "@/theme/navigation";

export default function TrainingProfileLayout() {
  const t = useT();
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen
        name="index"
        options={{ title: t("nav.trainingProfile") }}
      />
      <Stack.Screen name="[section]" options={{ title: "" }} />
    </Stack>
  );
}
