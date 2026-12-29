import { router } from "expo-router";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { Wordmark } from "@/components/wordmark";
import { useT } from "@/providers/i18n-provider";
import { useMarkLaunchReady } from "@/providers/launch-provider";

export default function CheckEmailScreen() {
  const t = useT();
  useMarkLaunchReady(true);
  return (
    <Screen safe>
      <Stack gap="lg">
        <Wordmark />
        <Stack gap="xs">
          <Text variant="title">{t("auth.checkEmailTitle")}</Text>
          <Text variant="bodySecondary">{t("auth.checkEmailBody")}</Text>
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
