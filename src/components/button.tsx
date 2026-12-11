import { useState } from "react";
import {
  ActivityIndicator,
  View,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import * as Haptics from "@/lib/haptics";
import { PressableScale } from "@/components/pressable-scale";
import { Icon, type IconName } from "@/components/icon";
import { Text } from "@/components/text";
import { useColors, type ColorTokens } from "@/providers/theme-provider";
import { useThemedStyles, radius, spacing, typography } from "@/theme";

type Variant = "primary" | "secondary" | "tertiary" | "destructive";
type Size = "lg" | "md" | "sm";

type Props = Omit<PressableProps, "style"> & {
  label: string;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: IconName;
  /** Light haptic on press. Defaults to on for primary buttons. */
  haptic?: boolean;
  style?: StyleProp<ViewStyle>;
};

const HEIGHT: Record<Size, number> = { lg: 56, md: 48, sm: 36 };

export function Button({
  label,
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  haptic,
  disabled,
  onPress,
  style,
  ...props
}: Props) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const [pressed, setPressed] = useState(false);
  const isDisabled = disabled || loading;
  const withHaptic = haptic ?? variant === "primary";
  const tone = labelColor(variant, colors);

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!isDisabled, busy: loading }}
      disabled={isDisabled}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      onPress={(event: GestureResponderEvent) => {
        if (withHaptic) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.(event);
      }}
      style={[
        styles.base,
        { minHeight: HEIGHT[size] },
        size === "sm" && styles.small,
        size === "lg" && styles.large,
        containerStyle(variant, pressed, colors),
        isDisabled && styles.disabled,
        style,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={tone} />
      ) : (
        <View style={styles.content}>
          {icon ? <Icon name={icon} size={size === "sm" ? 14 : 18} color={tone} /> : null}
          <Text
            style={[
              styles.label,
              size === "sm" && styles.smallLabel,
              size === "lg" && styles.largeLabel,
              { color: tone },
            ]}
            numberOfLines={1}
          >
            {label}
          </Text>
        </View>
      )}
    </PressableScale>
  );
}

function labelColor(variant: Variant, colors: ColorTokens) {
  switch (variant) {
    case "primary":
      return colors.accentText;
    case "secondary":
      return colors.text;
    case "tertiary":
      return colors.textSecondary;
    case "destructive":
      return colors.danger;
  }
}

function containerStyle(variant: Variant, pressed: boolean, colors: ColorTokens) {
  switch (variant) {
    case "primary":
      return { backgroundColor: pressed ? colors.accentPressed : colors.accent };
    case "secondary":
      return {
        backgroundColor: pressed ? colors.surfacePressed : colors.surfaceRaised,
      };
    case "tertiary":
      return {
        backgroundColor: pressed ? colors.surfaceRaised : "transparent",
      };
    case "destructive":
      return {
        backgroundColor: pressed ? colors.dangerSoft : "transparent",
      };
  }
}

function createStyles(_colors: ColorTokens) {
  return {
    base: {
      paddingHorizontal: spacing.lg,
      borderRadius: radius.full,
      borderCurve: "continuous" as const,
      alignItems: "center" as const,
      justifyContent: "center" as const,
    },
    small: {
      paddingHorizontal: spacing.md,
    },
    large: {
      paddingHorizontal: spacing.xl,
    },
    content: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      gap: spacing.xs,
    },
    label: {
      fontFamily: typography.family.bold,
      fontSize: typography.size.body,
    },
    smallLabel: {
      fontFamily: typography.family.semibold,
      fontSize: typography.size.label,
    },
    largeLabel: {
      fontSize: typography.size.heading,
      letterSpacing: typography.tracking.snug,
    },
    disabled: {
      opacity: 0.4,
    },
  };
}