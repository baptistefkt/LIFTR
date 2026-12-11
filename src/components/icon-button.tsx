import { type StyleProp, type ViewStyle } from "react-native";
import { PressableScale } from "@/components/pressable-scale";
import { Icon, type IconName, type IconTone } from "@/components/icon";
import { type ColorTokens } from "@/providers/theme-provider";
import { useThemedStyles, radius, touchTarget } from "@/theme";

type Props = {
  icon: IconName;
  label: string;
  onPress: () => void;
  tone?: IconTone;
  /** `filled` draws a raised circle behind the icon. */
  variant?: "plain" | "filled" | "accent";
  size?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({
  icon,
  label,
  onPress,
  tone = "strong",
  variant = "plain",
  size = 20,
  disabled,
  style,
}: Props) {
  const styles = useThemedStyles(createStyles);
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.base,
        variant === "filled" && styles.filled,
        variant === "accent" && styles.accent,
        disabled && styles.disabled,
        style,
      ]}
    >
      <Icon
        name={icon}
        size={size}
        tone={variant === "accent" ? "onAccent" : tone}
      />
    </PressableScale>
  );
}

function createStyles(colors: ColorTokens) {
  return {
    base: {
      width: touchTarget,
      height: touchTarget,
      borderRadius: radius.full,
      alignItems: "center" as const,
      justifyContent: "center" as const,
    },
    filled: {
      backgroundColor: colors.surfaceRaised,
    },
    accent: {
      backgroundColor: colors.accent,
    },
    disabled: {
      opacity: 0.4,
    },
  };
}