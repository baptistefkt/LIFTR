import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/theme";

type Props = {
  children: ReactNode;
  /**
   * `stack` clears the home indicator (modal/stack screens).
   * `tabs` sits above NativeTabs — only needs a small gap, not another inset.
   */
  edge?: "stack" | "tabs";
};

/**
 * Sticky call-to-action area pinned to the bottom of a screen, inside the
 * thumb zone and above the home indicator (or tab bar).
 */
export function BottomBar({ children, edge = "stack" }: Props) {
  const insets = useSafeAreaInsets();
  const paddingBottom =
    edge === "tabs" ? spacing.sm : insets.bottom + spacing.sm;
  return (
    <View style={[styles.bar, { paddingBottom }]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    gap: spacing.xs,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.screen,
    backgroundColor: colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
  },
});
