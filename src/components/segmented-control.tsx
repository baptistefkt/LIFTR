import { StyleSheet, View } from "react-native";
import * as Haptics from "@/lib/haptics";
import { PressableScale } from "@/components/pressable-scale";
import { Text } from "@/components/text";
import { colors, radius, typography } from "@/theme";

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  options: readonly Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
};

/**
 * Exclusive equal-width mode control. Selected segment is always accent —
 * same selected language as Chip. Prefer this for 2–4 mutually exclusive
 * modes; use Chip for wrap/filter/multi-select.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: Props<T>) {
  return (
    <View style={styles.track} accessibilityRole="tablist">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <PressableScale
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            scaleTo={0.98}
            onPress={() => {
              if (selected) return;
              void Haptics.selectionAsync();
              onChange(option.value);
            }}
            style={[styles.segment, selected && styles.selected]}
          >
            <Text style={[styles.label, selected && styles.selectedLabel]}>
              {option.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    padding: 4,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceRaised,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  segment: {
    flex: 1,
    minHeight: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  selected: {
    backgroundColor: colors.accent,
  },
  label: {
    fontFamily: typography.family.semibold,
    fontSize: typography.size.label,
    color: colors.textSecondary,
  },
  selectedLabel: {
    color: colors.accentText,
  },
});
