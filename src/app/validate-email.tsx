import { router } from "expo-router";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";

export default function ValidateEmailScreen() {
  return (
    <Screen>
      <Stack gap="md">
        <Text variant="title">Email confirmation</Text>
        <Text variant="bodySecondary">
          Confirming an email is not required yet. Sign in with your email and
          password.
        </Text>
        <Button
          label="Back to sign in"
          onPress={() => router.replace("/(auth)/sign-in")}
        />
      </Stack>
    </Screen>
  );
}
