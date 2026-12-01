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
  /** `accent` is a quiet tint for callouts that need attention. */
  tone?: "default" | "raised" | "accent";
  padded?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function Card({
  children,
  tone = "default",
  padded = true,
  onPress,
  accessibilityLabel,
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
  },
  accent: {
    backgroundColor: colors.accentSoft,
    borderColor: "rgba(198, 244, 50, 0.24)",
  },
  padded: {
    padding: spacing.md,
  },
});
