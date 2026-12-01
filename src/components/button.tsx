import {
  Pressable,
  StyleSheet,
  type PressableProps,
  ActivityIndicator,
} from "react-native";
import { Text } from "@/components/text";
import { colors, radius, spacing, typography } from "@/theme";

type Variant = "primary" | "secondary" | "ghost" | "danger";

type Props = PressableProps & {
  label: string;
  variant?: Variant;
  loading?: boolean;
  size?: "regular" | "compact";
};

export function Button({
  label,
  variant = "primary",
  loading = false,
  size = "regular",
  disabled,
  style,
  ...props
}: Props) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!isDisabled, busy: loading }}
      disabled={isDisabled}
      style={(state) => [
        styles.base,
        size === "compact" && styles.compact,
        styles[variant],
        state.pressed && styles[`${variant}Pressed` as const],
        isDisabled && styles.disabled,
        typeof style === "function" ? style(state) : style,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === "primary" ? colors.primaryText : colors.text}
        />
      ) : (
        <Text
          style={[
            styles.label,
            size === "compact" && styles.compactLabel,
            styles[`${variant}Label` as const],
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: spacing.xxxl,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
  },
  compact: {
    paddingHorizontal: spacing.sm,
  },
  compactLabel: {
    fontSize: typography.size.sm,
  },
  primary: {
    backgroundColor: colors.primary,
  },
  primaryPressed: {
    backgroundColor: colors.primaryPressed,
  },
  primaryLabel: {
    color: colors.primaryText,
  },
  secondary: {
    backgroundColor: colors.bgMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryPressed: {
    backgroundColor: colors.bgElevated,
  },
  secondaryLabel: {
    color: colors.text,
  },
  ghost: {
    backgroundColor: "transparent",
  },
  ghostPressed: {
    backgroundColor: colors.bgMuted,
  },
  ghostLabel: {
    color: colors.textSecondary,
  },
  danger: {
    backgroundColor: colors.danger,
  },
  dangerPressed: {
    opacity: 0.85,
  },
  dangerLabel: {
    color: colors.white,
  },
  disabled: {
    opacity: 0.5,
  },
  label: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
  },
});
