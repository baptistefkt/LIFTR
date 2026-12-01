import { StyleSheet, View } from "react-native";
import { Text } from "@/components/text";
import { colors, radius, spacing, typography } from "@/theme";

type Tone = "primary" | "muted" | "warning" | "danger";

type Props = {
  label: string | number;
  tone?: Tone;
};

export function Badge({ label, tone = "primary" }: Props) {
  return (
    <View style={[styles.base, styles[tone]]}>
      <Text style={[styles.text, styles[`${tone}Text` as const]]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    minWidth: spacing.lg,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: {
    backgroundColor: colors.primary,
  },
  muted: {
    backgroundColor: colors.bgMuted,
  },
  warning: {
    backgroundColor: colors.warning,
  },
  danger: {
    backgroundColor: colors.danger,
  },
  text: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
  },
  primaryText: {
    color: colors.primaryText,
  },
  mutedText: {
    color: colors.textSecondary,
  },
  warningText: {
    color: colors.primaryText,
  },
  dangerText: {
    color: colors.white,
  },
});
