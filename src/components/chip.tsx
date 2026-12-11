import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import * as Haptics from "@/lib/haptics";
import { PressableScale } from "@/components/pressable-scale";
import { Text } from "@/components/text";
import { type ColorTokens } from "@/providers/theme-provider";
import { useThemedStyles, radius, spacing, typography } from "@/theme";

type Size = "md" | "sm";

type Props = {
  label: string;
  selected?: boolean;
  onPress: () => void;
  /** `sm` for compact day/letter chips; `md` for filter and option chips. */
  size?: Size;
  maxWidth?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * Selection chip. Selected fill is always accent — same language as
 * SegmentedControl and WeekdayPicker. Use SegmentedControl for exclusive
 * equal-width modes; use Chip for wrap/filter/multi-select.
 */
export function Chip({
  label,
  selected = false,
  onPress,
  size = "md",
  maxWidth,
  style,
}: Props) {
  const styles = useThemedStyles(createStyles);
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      style={[
        styles.chip,
        size === "sm" && styles.chipSm,
        selected && styles.selected,
        maxWidth ? { maxWidth } : null,
        style,
      ]}
    >
      <Text
        numberOfLines={1}
        style={[
          styles.label,
          size === "sm" && styles.labelSm,
          selected && styles.selectedLabel,
        ]}
      >
        {label}
      </Text>
    </PressableScale>
  );
}

function createStyles(colors: ColorTokens) {
  return {
    chip: {
      minHeight: 36,
      paddingHorizontal: spacing.md,
      borderRadius: radius.full,
      backgroundColor: colors.surfaceRaised,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.hairline,
      alignItems: "center" as const,
      justifyContent: "center" as const,
    },
    chipSm: {
      minHeight: 32,
      minWidth: 40,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xxs,
    },
    selected: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },
    label: {
      fontFamily: typography.family.semibold,
      fontSize: typography.size.label,
      color: colors.textSecondary,
    },
    labelSm: {
      fontFamily: typography.family.bold,
      fontSize: typography.size.eyebrow,
    },
    selectedLabel: {
      color: colors.accentText,
    },
  };
}