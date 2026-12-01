import { router } from "expo-router";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { Wordmark } from "@/components/wordmark";

export default function CheckEmailScreen() {
  return (
    <Screen safe>
      <Stack gap="lg">
        <Wordmark />
        <Stack gap="xs">
          <Text variant="title">Email confirmation is off</Text>
          <Text variant="bodySecondary">
            Sign in with the email and password you used to create the account.
          </Text>
        </Stack>
        <Button
          size="lg"
          label="Back to sign in"
          onPress={() => router.replace("/(auth)/sign-in")}
        />
      </Stack>
    </Screen>
  );
}
