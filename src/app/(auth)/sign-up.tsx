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
import { t } from "@/i18n";
import { useT } from "@/providers/i18n-provider";
import { useMarkLaunchReady } from "@/providers/launch-provider";

export default function SignUpScreen() {
  const translate = useT();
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
  useMarkLaunchReady(!isAuthenticated);

  async function submit() {
    const address = email.trim().toLowerCase();
    if (!address || !password || pending) return;
    setEmailError(null);
    setPasswordError(null);
    if (!isEmail(address)) {
      setEmailError(t("auth.error.invalidEmail"));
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
        <Text variant="title">{translate("auth.signUpTitle")}</Text>
        <Text variant="bodySecondary">{translate("auth.signUpBody")}</Text>
      </View>

      <Stack gap="md">
        <TextField
          label={translate("auth.email")}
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
          label={translate("auth.password")}
          secureTextEntry={!showPassword}
          autoComplete="new-password"
          textContentType="newPassword"
          value={password}
          onChangeText={setPassword}
          returnKeyType="go"
          onSubmitEditing={() => {
            void submit();
          }}
          hint={translate("auth.passwordHint", {
            count: DEFAULT_MIN_PASSWORD_LENGTH,
          })}
          error={passwordError}
          trailing={
            <IconButton
              icon={showPassword ? icons.eyeOff : icons.eye}
              label={
                showPassword
                  ? translate("auth.hidePassword")
                  : translate("auth.showPassword")
              }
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
          label={translate("auth.createAccount")}
          loading={pending}
          disabled={!email.trim() || !password}
          onPress={() => {
            void submit();
          }}
        />
        <TextLink
          href="/(auth)/sign-in"
          prefix={translate("auth.alreadyHaveAccount")}
          label={translate("auth.signIn")}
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
      return { field: "email", message: t("auth.error.emailTaken") };
    case "PASSWORD_TOO_SHORT":
      return {
        field: "password",
        message: t("auth.error.passwordTooShort", {
          count: userError.minimumLength,
        }),
      };
    case "PASSWORD_TOO_COMMON":
      return {
        field: "password",
        message: t("auth.error.passwordTooCommon"),
      };
    case "USERNAME_HAS_INVALID_CHARACTERS":
    case "USERNAME_HAS_SURROUNDING_WHITESPACE":
    case "USERNAME_TOO_LONG":
    case "USERNAME_TOO_SHORT":
      return { field: "email", message: t("auth.error.invalidEmail") };
    default:
      return {
        field: "password",
        message: t("auth.error.generic"),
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
