import { router } from "expo-router";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { useT } from "@/providers/i18n-provider";
import { useMarkLaunchReady } from "@/providers/launch-provider";

export default function ValidateEmailScreen() {
  const t = useT();
  useMarkLaunchReady(true);
  return (
    <Screen>
      <Stack gap="lg">
        <Stack gap="xs">
          <Text variant="title">{t("auth.validateTitle")}</Text>
          <Text variant="bodySecondary">{t("auth.validateBody")}</Text>
        </Stack>
        <Button
          size="lg"
          label={t("auth.backToSignIn")}
          onPress={() => router.replace("/(auth)/sign-in")}
        />
      </Stack>
    </Screen>
  );
}
