import { router } from "expo-router";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";

export default function ResetPasswordScreen() {
  return (
    <Screen>
      <Stack gap="lg">
        <Stack gap="xs">
          <Text variant="title">Reset password</Text>
          <Text variant="bodySecondary">
            Finishing a password reset on this screen is not available yet.
          </Text>
        </Stack>
        <Button
          label="Back to sign in"
          variant="secondary"
          onPress={() => router.replace("/(auth)/sign-in")}
        />
      </Stack>
    </Screen>
  );
}
