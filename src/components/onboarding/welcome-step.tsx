import { StyleSheet, View } from "react-native";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Wordmark } from "@/components/wordmark";
import { spacing } from "@/theme";

export function WelcomeStep() {
  return (
    <Stack gap="lg">
      <View style={styles.brand}>
        <Wordmark />
      </View>
      <Stack gap="sm">
        <Text variant="largeTitle">Build your training profile</Text>
        <Text variant="bodySecondary">
          A few optional questions help LIFTR tailor progression later. You can
          skip any step — or the whole flow — and finish from Profile anytime.
        </Text>
      </Stack>
    </Stack>
  );
}

const styles = StyleSheet.create({
  brand: {
    paddingTop: spacing.sm,
  },
});
