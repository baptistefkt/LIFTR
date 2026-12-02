import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/theme";

type Props = {
  children: ReactNode;
};

/**
 * Sticky call-to-action area pinned to the bottom of a screen, inside the
 * thumb zone and above the home indicator.
 */
export function BottomBar({ children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bar,
        // Safe-area inset plus breathing room so CTAs clear the home indicator.
        { paddingBottom: insets.bottom + spacing.md },
      ]}
    >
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
