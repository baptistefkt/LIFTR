import { Text as RNText, type TextProps as RNTextProps, StyleSheet } from "react-native";
import { colors, typography } from "@/theme";

type Variant = "body" | "bodySecondary" | "caption" | "title" | "hero" | "label";

type Props = RNTextProps & {
  variant?: Variant;
};

export function Text({ variant = "body", style, ...props }: Props) {
  return <RNText {...props} style={[styles.base, styles[variant], style]} />;
}

const styles = StyleSheet.create({
  base: {
    color: colors.text,
  },
  body: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.regular,
  },
  bodySecondary: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.regular,
    color: colors.textSecondary,
  },
  caption: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.regular,
    color: colors.textMuted,
  },
  label: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.textSecondary,
  },
  title: {
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
  },
  hero: {
    fontSize: typography.size.hero,
    fontWeight: typography.weight.bold,
  },
});
