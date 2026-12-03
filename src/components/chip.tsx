import { StyleSheet } from "react-native";
import * as Haptics from "@/lib/haptics";
import { PressableScale } from "@/components/pressable-scale";
import { Text } from "@/components/text";
import { colors, radius, spacing, typography } from "@/theme";

type Props = {
  label: string;
  selected?: boolean;
  onPress: () => void;
  maxWidth?: number;
};

/** Selection chip. Selected state is inverted (light on dark), not accent. */
export function Chip({ label, selected = false, onPress, maxWidth }: Props) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      style={[styles.chip, selected && styles.selected, maxWidth ? { maxWidth } : null]}
    >
      <Text
        numberOfLines={1}
        style={[styles.label, selected && styles.selectedLabel]}
      >
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceRaised,
    alignItems: "center",
    justifyContent: "center",
  },
  selected: {
    backgroundColor: colors.text,
  },
  label: {
    fontFamily: typography.family.semibold,
    fontSize: typography.size.label,
    color: colors.textSecondary,
  },
  selectedLabel: {
    color: colors.bg,
  },
});
