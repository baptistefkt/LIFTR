import { StyleSheet, View } from "react-native";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Wordmark } from "@/components/wordmark";
import { spacing } from "@/theme";
import { useT } from "@/providers/i18n-provider";

export function WelcomeStep() {
  const t = useT();
  return (
    <Stack gap="lg">
      <View style={styles.brand}>
        <Wordmark />
      </View>
      <Stack gap="sm">
        <Text variant="largeTitle">{t("onboarding.welcomeTitle")}</Text>
        <Text variant="bodySecondary">{t("onboarding.welcomeBody")}</Text>
      </Stack>
    </Stack>
  );
}

const styles = StyleSheet.create({
  brand: {
    paddingTop: spacing.sm,
  },
});
