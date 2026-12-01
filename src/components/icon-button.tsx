import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { PressableScale } from "@/components/pressable-scale";
import { Icon, type IconName, type IconTone } from "@/components/icon";
import { colors, radius, touchTarget } from "@/theme";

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

const styles = StyleSheet.create({
  base: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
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
});
