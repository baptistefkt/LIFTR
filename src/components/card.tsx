import type { ReactNode } from "react";
import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { PressableScale } from "@/components/pressable-scale";
import { colors, radius, spacing } from "@/theme";

type Props = {
  children: ReactNode;
  /**
   * `raised` = elevated surface. `accent` = soft lime tint + solid accent
   * outline — for selected choice cards (clearly distinct from idle).
   */
  tone?: "default" | "raised" | "accent";
  padded?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityState?: { selected?: boolean; disabled?: boolean };
  style?: StyleProp<ViewStyle>;
};

export function Card({
  children,
  tone = "default",
  padded = true,
  onPress,
  accessibilityLabel,
  accessibilityState,
  style,
}: Props) {
  const cardStyle = [
    styles.card,
    tone === "raised" && styles.raised,
    tone === "accent" && styles.accent,
    padded && styles.padded,
    style,
  ];

  if (onPress) {
    return (
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={accessibilityState}
        onPress={onPress}
        scaleTo={0.985}
        style={cardStyle}
      >
        {children}
      </PressableScale>
    );
  }
  return <View style={cardStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    overflow: "hidden",
  },
  raised: {
    backgroundColor: colors.surfaceRaised,
    // Slightly stronger edge so elevated cards don’t melt into the page.
    borderColor: colors.hairlineStrong,
  },
  accent: {
    backgroundColor: colors.accentSoft,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  padded: {
    padding: spacing.md,
  },
});
