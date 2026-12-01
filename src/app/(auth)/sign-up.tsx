import { useState } from "react";
import { Link, Redirect, router } from "expo-router";
import { useConvexAuth, useMutation } from "convex/react";
import { useSignUpWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import { DEFAULT_MIN_PASSWORD_LENGTH } from "@convex-dev/auth/methods/username-password";
import { api } from "../../../convex/_generated/api";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/button";
import { colors } from "@/theme";

export default function SignUpScreen() {
  const { isAuthenticated } = useConvexAuth();
  const { signUp, pending } = useSignUpWithUsernamePassword(api.auth);
  const rememberEmail = useMutation(api.users.rememberEmail);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const address = email.trim().toLowerCase();
    if (!address || !password || pending) return;
    setError(null);
    if (!isEmail(address)) {
      setError("Enter a valid email address.");
      return;
    }
    const result = await signUp({ username: address, password });
    if (result.status !== "complete") {
      setError(mapSignUpError(result.userError));
      return;
    }
    await rememberEmail({ email: address });
    router.replace("/(app)/(tabs)/home");
  }

  if (isAuthenticated) {
    return <Redirect href="/(app)/(tabs)/home" />;
  }

  return (
    <Screen>
      <Stack gap="lg">
        <Stack gap="xs">
          <Text variant="title">Create your LIFTR account</Text>
          <Text variant="bodySecondary">
            Use your email and a password. You can sign in right away.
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
          autoComplete="new-password"
          textContentType="newPassword"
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
          label={pending ? "Creating…" : "Create account"}
          loading={pending}
          disabled={!email.trim() || !password}
          onPress={() => {
            void submit();
          }}
        />
        <Link href="/(auth)/sign-in">
          <Text variant="bodySecondary">Already have an account? Sign in</Text>
        </Link>
        <Text variant="caption">
          Minimum password length: {DEFAULT_MIN_PASSWORD_LENGTH}
        </Text>
      </Stack>
    </Screen>
  );
}

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function mapSignUpError(userError: {
  error: string;
  minimumLength?: number;
}) {
  switch (userError.error) {
    case "USERNAME_TAKEN":
      return "That email is already registered.";
    case "PASSWORD_TOO_SHORT":
      return `Password must be at least ${userError.minimumLength} characters.`;
    case "PASSWORD_TOO_COMMON":
      return "This password is too common. Choose another.";
    case "USERNAME_HAS_INVALID_CHARACTERS":
    case "USERNAME_HAS_SURROUNDING_WHITESPACE":
    case "USERNAME_TOO_LONG":
    case "USERNAME_TOO_SHORT":
      return "Enter a valid email address.";
    default:
      return "Something went wrong. Please try again.";
  }
}
