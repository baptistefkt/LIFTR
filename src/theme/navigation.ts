import type { NativeStackNavigationOptions } from "expo-router";
import { colors } from "./colors";
import { fontFamily, typography } from "./typography";

/** Shared native-stack options: transparent, quiet headers on the app background. */
export const stackScreenOptions: NativeStackNavigationOptions = {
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
