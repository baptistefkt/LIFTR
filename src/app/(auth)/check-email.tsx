import { Link } from "expo-router";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";

export default function CheckEmailScreen() {
  return (
    <Screen>
      <Stack gap="md">
        <Text variant="bodySecondary">
          Email confirmation is off for now. Sign in with the email and
          password you used to create the account.
        </Text>
        <Link href="/(auth)/sign-in">
          <Text>Back to sign in</Text>
        </Link>
      </Stack>
    </Screen>
  );
}
