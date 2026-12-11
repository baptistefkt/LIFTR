import type { NativeStackNavigationOptions } from "expo-router";
import type { ColorTokens } from "./colors";
import { fontFamily, typography } from "./typography";

/** Shared native-stack options: transparent, quiet headers on the app background. */
export function stackScreenOptions(
  colors: ColorTokens,
): NativeStackNavigationOptions {
  return {
    headerStyle: { backgroundColor: colors.bg },
    headerTintColor: colors.text,
    headerShadowVisible: false,
    headerTitleStyle: {
      fontFamily: fontFamily.semibold,
      fontSize: typography.size.body,
      color: colors.text,
    },
    headerBackButtonDisplayMode: "minimal",
    contentStyle: { backgroundColor: colors.bg },
  };
}
