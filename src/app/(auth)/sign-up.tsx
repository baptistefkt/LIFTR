import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Redirect, router } from "expo-router";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useSignUpWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import { DEFAULT_MIN_PASSWORD_LENGTH } from "@convex-dev/auth/methods/username-password";
import { api } from "../../../convex/_generated/api";
import { ONBOARDING_HREF, postAuthHref } from "@/lib/onboarding-gate";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/button";
import { IconButton } from "@/components/icon-button";
import { TextLink } from "@/components/text-link";
import { Wordmark } from "@/components/wordmark";
import { icons } from "@/components/icon";
import { spacing } from "@/theme";

export default function SignUpScreen() {
  const { isAuthenticated } = useConvexAuth();
  const profile = useQuery(
    api.athleteProfiles.mine,
    isAuthenticated ? {} : "skip",
  );
  const { signUp, pending } = useSignUpWithUsernamePassword(api.auth);
  const rememberEmail = useMutation(api.users.rememberEmail);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  async function submit() {
    const address = email.trim().toLowerCase();
    if (!address || !password || pending) return;
    setEmailError(null);
    setPasswordError(null);
    if (!isEmail(address)) {
      setEmailError("Enter a valid email address.");
      return;
    }
    const result = await signUp({ username: address, password });
    if (result.status !== "complete") {
      const mapped = mapSignUpError(result.userError);
      if (mapped.field === "email") setEmailError(mapped.message);
      else setPasswordError(mapped.message);
      return;
    }
    await rememberEmail({ email: address });
    router.replace(ONBOARDING_HREF);
  }

  if (isAuthenticated) {
    if (profile === undefined) return null;
    return <Redirect href={postAuthHref(profile?.onboardingStatus)} />;
  }

  return (
    <Screen safe style={styles.content}>
      <View style={styles.brand}>
        <Wordmark />
        <Text variant="title">Create your account</Text>
        <Text variant="bodySecondary">
          Use your email and a password. You can sign in right away.
        </Text>
      </View>

      <Stack gap="md">
        <TextField
          label="Email"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
          value={email}
          onChangeText={setEmail}
          error={emailError}
        />
        <TextField
          label="Password"
          secureTextEntry={!showPassword}
          autoComplete="new-password"
          textContentType="newPassword"
          value={password}
          onChangeText={setPassword}
          returnKeyType="go"
          onSubmitEditing={() => {
            void submit();
          }}
          hint={`At least ${DEFAULT_MIN_PASSWORD_LENGTH} characters.`}
          error={passwordError}
          trailing={
            <IconButton
              icon={showPassword ? icons.eyeOff : icons.eye}
              label={showPassword ? "Hide password" : "Show password"}
              tone="default"
              size={18}
              onPress={() => setShowPassword((value) => !value)}
            />
          }
        />
      </Stack>

      <Stack gap="xs">
        <Button
          size="lg"
          label="Create account"
          loading={pending}
          disabled={!email.trim() || !password}
          onPress={() => {
            void submit();
          }}
        />
        <TextLink
          href="/(auth)/sign-in"
          prefix="Already have an account?"
          label="Sign in"
          replace
        />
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
}): { field: "email" | "password"; message: string } {
  switch (userError.error) {
    case "USERNAME_TAKEN":
      return { field: "email", message: "That email is already registered." };
    case "PASSWORD_TOO_SHORT":
      return {
        field: "password",
        message: `Password must be at least ${userError.minimumLength} characters.`,
      };
    case "PASSWORD_TOO_COMMON":
      return {
        field: "password",
        message: "This password is too common. Choose another.",
      };
    case "USERNAME_HAS_INVALID_CHARACTERS":
    case "USERNAME_HAS_SURROUNDING_WHITESPACE":
    case "USERNAME_TOO_LONG":
    case "USERNAME_TOO_SHORT":
      return { field: "email", message: "Enter a valid email address." };
    default:
      return {
        field: "password",
        message: "Something went wrong. Please try again.",
      };
  }
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xl,
    paddingTop: spacing.xxl,
  },
  brand: {
    gap: spacing.sm,
  },
});
