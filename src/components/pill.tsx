import { StyleSheet, View } from "react-native";
import { Icon, type IconName } from "@/components/icon";
import { Text } from "@/components/text";
import { colors, radius, spacing, typography } from "@/theme";

type Tone = "neutral" | "accent" | "warning" | "danger";

type Props = {
  label: string | number;
  tone?: Tone;
  icon?: IconName;
  /** Solid fill for the single most important pill on a screen. */
  solid?: boolean;
};

const SOFT: Record<Tone, { bg: string; fg: string; border: string }> = {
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

export function Pill({ label, tone = "neutral", icon, solid }: Props) {
  const palette =
    solid && tone === "accent"
      ? { bg: colors.accent, fg: colors.accentText, border: colors.accent }
      : SOFT[tone];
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

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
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
});
