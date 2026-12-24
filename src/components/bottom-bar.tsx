import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import {
  initialWindowMetrics,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { type ColorTokens } from "@/providers/theme-provider";
import { tabBarOverlayInset, useThemedStyles, spacing } from "@/theme";

type Props = {
  children: ReactNode;
  /**
   * `stack` clears the home indicator (modal/stack screens).
   * `tabs` sits above the translucent tab bar and system inset.
   */
  edge?: "stack" | "tabs";
};

/**
 * Sticky call-to-action area pinned to the bottom of a screen, inside the
 * thumb zone and above the home indicator (or tab bar).
 */
export function BottomBar({ children, edge = "stack" }: Props) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(
    insets.bottom,
    initialWindowMetrics?.insets.bottom ?? 0,
  );
  const paddingBottom =
    edge === "tabs"
      ? tabBarOverlayInset(bottomInset) + spacing.sm
      : bottomInset + spacing.sm;
  return (
    <View style={[styles.bar, { paddingBottom }]}>
      {children}
    </View>
  );
}

function createStyles(colors: ColorTokens) {
  return {
    bar: {
      gap: spacing.sm,
      paddingTop: spacing.sm,
      paddingHorizontal: spacing.screen,
      backgroundColor: colors.bg,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.hairline,
    },
  };
}