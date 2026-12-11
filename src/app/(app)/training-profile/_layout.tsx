import { Stack } from "expo-router";
import { useT } from "@/providers/i18n-provider";
import { useColors } from "@/providers/theme-provider";
import { stackScreenOptions } from "@/theme/navigation";

export default function TrainingProfileLayout() {
  const t = useT();
  const colors = useColors();
  return (
    <Stack screenOptions={stackScreenOptions(colors)}>
      <Stack.Screen
        name="index"
        options={{ title: t("nav.trainingProfile") }}
      />
      <Stack.Screen name="[section]" options={{ title: "" }} />
    </Stack>
  );
}
