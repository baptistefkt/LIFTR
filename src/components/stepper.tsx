import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/text";
import { Icon, icons } from "@/components/icon";
import { colors, radius, spacing } from "@/theme";

type Props = {
  label: string;
  value: number;
  onChange: (next: number) => void;
  min?: number;
  step?: number;
  format?: (value: number) => string;
};

export function Stepper({
  label,
  value,
  onChange,
  min = 0,
  step = 1,
  format,
}: Props) {
  const display = format ? format(value) : String(value);
  const decrease = () => onChange(round(Math.max(min, value - step)));
  const increase = () => onChange(round(value + step));

  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Decrease ${label}`}
        onPress={decrease}
        style={styles.hit}
      >
        <Icon name={icons.minus} size={16} color={colors.text} />
      </Pressable>
      <Text style={styles.value}>{display}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Increase ${label}`}
        onPress={increase}
        style={styles.hit}
      >
        <Icon name={icons.plus} size={16} color={colors.text} />
      </Pressable>
    </View>
  );
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}

const styles = StyleSheet.create({
  row: {
    minHeight: spacing.xxxl,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  label: {
    flex: 1,
  },
  value: {
    minWidth: spacing.xxxl,
    textAlign: "center",
  },
  hit: {
    minWidth: spacing.xxxl,
    minHeight: spacing.xxxl,
    borderRadius: radius.md,
    borderCurve: "continuous",
    backgroundColor: colors.bgMuted,
    alignItems: "center",
    justifyContent: "center",
  },
});
