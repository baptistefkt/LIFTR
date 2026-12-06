import { StyleSheet, View } from "react-native";
import { Chip } from "@/components/chip";
import { weekdayShortLabel, type WeekdayIndex } from "@/lib/weekdays";
import { useT } from "@/providers/i18n-provider";
import { spacing } from "@/theme";

type Props = {
  value: number[];
  onChange: (next: number[]) => void;
};

/** Compact multi-select day chips — same accent selected language as `Chip`. */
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
          <Chip
            key={day}
            label={label}
            size="sm"
            selected={on}
            onPress={() => toggle(day)}
          />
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
});
