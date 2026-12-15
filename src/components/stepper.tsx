import { View, type StyleProp, type ViewStyle } from "react-native";
import * as Haptics from "@/lib/haptics";
import { PressableScale } from "@/components/pressable-scale";
import { Icon, icons } from "@/components/icon";
import { Text } from "@/components/text";
import { useT } from "@/providers/i18n-provider";
import { type ColorTokens } from "@/providers/theme-provider";
import { useThemedStyles, radius, spacing, touchTarget, typography } from "@/theme";

type Props = {
  label: string;
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  step?: number;
  format?: (value: number) => string;
  /** `inline` is a bare control; `tile` adds a card with the label on top. */
  variant?: "tile" | "inline";
  /** `hero` enlarges the value (session set logging). */
  size?: "default" | "hero";
  style?: StyleProp<ViewStyle>;
};

export function Stepper({
  label,
  value,
  onChange,
  min = 0,
  max,
  step = 1,
  format,
  variant = "tile",
  size = "default",
  style,
}: Props) {
  const t = useT();
  const styles = useThemedStyles(createStyles);
  const display = format ? format(value) : String(value);
  const canDecrease = value > min;
  const canIncrease = max == null || value < max;
  const hero = size === "hero";

  const change = (next: number) => {
    void Haptics.selectionAsync();
    onChange(round(next));
  };

  const control = (
    <View style={[styles.control, hero && styles.controlHero]}>
      <StepButton
        label={t("common.decreaseA11y", { label })}
        icon="minus"
        disabled={!canDecrease}
        hero={hero}
        onPress={() => change(Math.max(min, value - step))}
      />
      <Text
        style={[styles.value, hero && styles.valueHero]}
        tabular
        numberOfLines={1}
      >
        {display}
      </Text>
      <StepButton
        label={t("common.increaseA11y", { label })}
        icon="plus"
        disabled={!canIncrease}
        hero={hero}
        onPress={() => change(max == null ? value + step : Math.min(max, value + step))}
      />
    </View>
  );

  if (variant === "inline") {
    return <View style={style}>{control}</View>;
  }

  return (
    <View style={[styles.tile, style]}>
      <Text variant="caption">{label}</Text>
      {control}
    </View>
  );
}

function StepButton({
  label,
  icon,
  disabled,
  hero,
  onPress,
}: {
  label: string;
  icon: "minus" | "plus";
  disabled: boolean;
  hero?: boolean;
  onPress: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={[styles.hit, hero && styles.hitHero, disabled && styles.hitDisabled]}
    >
      <Icon name={icons[icon]} size={hero ? 20 : 16} tone="strong" />
    </PressableScale>
  );
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}

function createStyles(colors: ColorTokens) {
  return {
    tile: {
      flex: 1,
      gap: spacing.xs,
      padding: spacing.sm,
      borderRadius: radius.md,
      borderCurve: "continuous" as const,
      backgroundColor: colors.surfaceRaised,
    },
    control: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      justifyContent: "space-between" as const,
      gap: spacing.xs,
    },
    controlHero: {
      gap: spacing.sm,
      minWidth: 260,
    },
    value: {
      flex: 1,
      textAlign: "center" as const,
      fontFamily: typography.family.bold,
      fontSize: typography.size.heading,
    },
    valueHero: {
      flex: 0,
      minWidth: 96,
      fontFamily: typography.family.extrabold,
      fontSize: typography.size.display,
      letterSpacing: typography.tracking.tight,
      lineHeight: typography.size.display,
    },
    hit: {
      width: touchTarget,
      height: touchTarget,
      borderRadius: radius.full,
      backgroundColor: colors.surfacePressed,
      alignItems: "center" as const,
      justifyContent: "center" as const,
    },
    hitHero: {
      width: 48,
      height: 48,
    },
    hitDisabled: {
      opacity: 0.35,
    },
  };
}