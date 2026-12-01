import { useState } from "react";
import { Link, Redirect } from "expo-router";
import { useConvexAuth, useMutation } from "convex/react";
import { useSignInWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import { api } from "../../../convex/_generated/api";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/button";
import { colors } from "@/theme";

export default function SignInScreen() {
  const { isAuthenticated } = useConvexAuth();
  const { signIn, pending } = useSignInWithUsernamePassword(api.auth);
  const rememberEmail = useMutation(api.users.rememberEmail);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!email.trim() || !password || pending) return;
    setError(null);
    const address = email.trim().toLowerCase();
    const result = await signIn({ username: address, password });
    if (result.status === "complete") {
      await rememberEmail({ email: address });
      return;
    }
    setError(mapSignInError(result.userError));
  }

  if (isAuthenticated) {
    return <Redirect href="/(app)/(tabs)/home" />;
  }

  return (
    <Screen>
      <Stack gap="lg">
        <Stack gap="xs">
          <Text variant="hero">LIFTR</Text>
          <Text variant="bodySecondary">
            Sign in to train offline and sync when you are back online.
          </Text>
        </Stack>

        <TextField
          label="Email"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
          value={email}
          onChangeText={setEmail}
        />
        <TextField
          label="Password"
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          value={password}
          onChangeText={setPassword}
          returnKeyType="go"
          onSubmitEditing={() => {
            void submit();
          }}
        />
        {error ? (
          <Text variant="caption" style={{ color: colors.danger }}>
            {error}
          </Text>
        ) : null}
        <Button
          label={pending ? "Signing in…" : "Sign in"}
          loading={pending}
          disabled={!email.trim() || !password}
          onPress={() => {
            void submit();
          }}
        />
        <Link href="/(auth)/sign-up">
          <Text variant="bodySecondary">Need an account? Create one</Text>
        </Link>
      </Stack>
    </Screen>
  );
}

function mapSignInError(userError: { error: string; retryAfterMs?: number }) {
  switch (userError.error) {
    case "USER_NOT_FOUND":
      return "No account exists with that email.";
    case "INVALID_CREDENTIALS":
      return "Incorrect email or password.";
    case "RATE_LIMITED":
      return `Too many attempts. Try again soon.`;
    default:
      return "Something went wrong. Please try again.";
  }
}
