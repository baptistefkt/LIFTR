import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Redirect } from "expo-router";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useSignInWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import { api } from "../../../convex/_generated/api";
import { postAuthHref } from "@/lib/onboarding-gate";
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

export default function SignInScreen() {
  const translate = useT();
  const { isAuthenticated } = useConvexAuth();
  const profile = useQuery(
    api.athleteProfiles.mine,
    isAuthenticated ? {} : "skip",
  );
  const { signIn, pending } = useSignInWithUsernamePassword(api.auth);
  const rememberEmail = useMutation(api.users.rememberEmail);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useMarkLaunchReady(!isAuthenticated);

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
    if (profile === undefined) return null;
    return <Redirect href={postAuthHref(profile?.onboardingStatus)} />;
  }

  return (
    <Screen safe style={styles.content}>
      <View style={styles.brand}>
        <Wordmark />
        <Text variant="bodySecondary">{translate("auth.tagline")}</Text>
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
        />
        <TextField
          label={translate("auth.password")}
          secureTextEntry={!showPassword}
          autoComplete="current-password"
          textContentType="password"
          value={password}
          onChangeText={setPassword}
          returnKeyType="go"
          onSubmitEditing={() => {
            void submit();
          }}
          error={error}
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
          label={translate("auth.signIn")}
          loading={pending}
          disabled={!email.trim() || !password}
          onPress={() => {
            void submit();
          }}
        />
        <TextLink
          href="/(auth)/sign-up"
          prefix={translate("auth.newToLiftr")}
          label={translate("auth.createAccount")}
        />
      </Stack>
    </Screen>
  );
}

function mapSignInError(userError: { error: string; retryAfterMs?: number }) {
  switch (userError.error) {
    case "USER_NOT_FOUND":
      return t("auth.error.userNotFound");
    case "INVALID_CREDENTIALS":
      return t("auth.error.invalidCredentials");
    case "RATE_LIMITED":
      return t("auth.error.rateLimited");
    default:
      return t("auth.error.generic");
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
