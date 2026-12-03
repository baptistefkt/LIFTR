import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/text";
import { weekdayShortLabel, type WeekdayIndex } from "@/lib/weekdays";
import { useT } from "@/providers/i18n-provider";
import { colors, radius, spacing, typography } from "@/theme";

type Props = {
  value: number[];
  onChange: (next: number[]) => void;
};

export function WeekdayPicker({ value, onChange }: Props) {
  const t = useT();
  void t; // ensure re-render on locale change
  const selected = new Set(value);

  function toggle(day: WeekdayIndex) {
    const next = selected.has(day)
      ? value.filter((d) => d !== day)
      : [...value, day].sort((a, b) => a - b);
    onChange(next);
  }

  return (
    <View style={styles.row} accessibilityRole="summary">
      {([0, 1, 2, 3, 4, 5, 6] as WeekdayIndex[]).map((day) => {
        const label = weekdayShortLabel(day);
        const on = selected.has(day);
        return (
          <Pressable
            key={day}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={label}
            onPress={() => toggle(day)}
            style={[styles.chip, on && styles.chipOn]}
          >
            <Text style={[styles.label, on && styles.labelOn]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  chip: {
    minWidth: 40,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceRaised,
    alignItems: "center",
  },
  chipOn: {
    backgroundColor: colors.accent,
  },
  label: {
    fontFamily: typography.family.bold,
    fontSize: typography.size.eyebrow,
    color: colors.textSecondary,
  },
  labelOn: {
    color: colors.accentText,
  },
});
