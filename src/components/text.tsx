import { Text as RNText, type TextProps as RNTextProps } from "react-native";
import { type ColorTokens } from "@/providers/theme-provider";
import { useThemedStyles, typography } from "@/theme";

export type TextVariant =
  | "display"
  | "largeTitle"
  | "headline"
  | "title"
  | "heading"
  | "body"
  | "bodySecondary"
  | "label"
  | "caption"
  | "eyebrow";

type Props = RNTextProps & {
  variant?: TextVariant;
  /** Fixed-width digits so timers and counters do not jitter. */
  tabular?: boolean;
};

export function Text({
  variant = "body",
  tabular = false,
  style,
  ...props
}: Props) {
  const styles = useThemedStyles(createStyles);
  return (
    <RNText
      {...props}
      style={[styles.base, styles[variant], tabular && styles.tabular, style]}
    />
  );
}

const { family, size, tracking } = typography;

function createStyles(colors: ColorTokens) {
  return {
    base: {
      color: colors.text,
      fontFamily: family.regular,
    },
    tabular: {
      fontVariant: ["tabular-nums"] as const,
    },
    display: {
      fontFamily: family.extrabold,
      fontSize: size.display,
      lineHeight: size.display * 1.05,
      letterSpacing: tracking.tight,
    },
    largeTitle: {
      fontFamily: family.extrabold,
      fontSize: size.largeTitle,
      lineHeight: size.largeTitle * 1.15,
      letterSpacing: tracking.tight,
    },
    headline: {
      fontFamily: family.bold,
      fontSize: size.headline,
      lineHeight: size.headline * 1.15,
      letterSpacing: tracking.snug,
    },
    title: {
      fontFamily: family.bold,
      fontSize: size.title,
      lineHeight: size.title * 1.25,
      letterSpacing: tracking.snug,
    },
    heading: {
      fontFamily: family.semibold,
      fontSize: size.heading,
      lineHeight: size.heading * 1.3,
    },
    body: {
      fontFamily: family.medium,
      fontSize: size.body,
      lineHeight: size.body * 1.4,
    },
    bodySecondary: {
      fontFamily: family.regular,
      fontSize: size.body,
      lineHeight: size.body * 1.45,
      color: colors.textSecondary,
    },
    label: {
      fontFamily: family.semibold,
      fontSize: size.label,
      lineHeight: size.label * 1.3,
      color: colors.textSecondary,
    },
    caption: {
      fontFamily: family.medium,
      fontSize: size.caption,
      lineHeight: size.caption * 1.35,
      color: colors.textMuted,
    },
    eyebrow: {
      fontFamily: family.bold,
      fontSize: size.eyebrow,
      lineHeight: size.eyebrow * 1.3,
      letterSpacing: tracking.wide,
      textTransform: "uppercase" as const,
      color: colors.textMuted,
    },
  };
}