import { StyleSheet, View } from "react-native";
import { Icon, type IconName } from "@/components/icon";
import { Text } from "@/components/text";
import { useColors, type ColorTokens } from "@/providers/theme-provider";
import { useThemedStyles, radius, spacing, typography } from "@/theme";

type Tone = "neutral" | "accent" | "warning" | "danger";

type Props = {
  label: string | number;
  tone?: Tone;
  icon?: IconName;
  /** Solid fill for the single most important pill on a screen. */
  solid?: boolean;
};

function softPalette(
  colors: ColorTokens,
): Record<Tone, { bg: string; fg: string; border: string }> {
  return {
    neutral: {
      bg: colors.surfaceRaised,
      fg: colors.textSecondary,
      border: colors.hairline,
    },
    accent: {
      bg: colors.accentSoft,
      fg: colors.accent,
      border: colors.accentBorder,
    },
    warning: {
      bg: colors.warningSoft,
      fg: colors.warning,
      border: colors.warningBorder,
    },
    danger: {
      bg: colors.dangerSoft,
      fg: colors.danger,
      border: colors.dangerBorder,
    },
  };
}

export function Pill({ label, tone = "neutral", icon, solid }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const soft = softPalette(colors);
  const palette =
    solid && tone === "accent"
      ? { bg: colors.accent, fg: colors.accentText, border: colors.accent }
      : soft[tone];
  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
        },
      ]}
    >
      {icon ? <Icon name={icon} size={11} color={palette.fg} /> : null}
      <Text style={[styles.text, { color: palette.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

function createStyles(_colors: ColorTokens) {
  return {
    base: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      alignSelf: "flex-start" as const,
      gap: 4,
      paddingHorizontal: spacing.xs + 2,
      paddingVertical: 3,
      borderRadius: radius.full,
      borderWidth: StyleSheet.hairlineWidth,
    },
    text: {
      fontFamily: typography.family.bold,
      fontSize: typography.size.eyebrow,
      lineHeight: 16,
    },
  };
}