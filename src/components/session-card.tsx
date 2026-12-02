import { StyleSheet, View } from "react-native";
import { Card } from "@/components/card";
import { Icon, icons } from "@/components/icon";
import { Pill } from "@/components/pill";
import { Text } from "@/components/text";
import { colors, radius, spacing, typography } from "@/theme";

type Props = {
  index: number;
  name: string;
  exerciseCount: number;
  weekdaysLabel?: string | null;
  onPress: () => void;
};

/** Session tile with a square index badge — reads as a workout day, not a program. */
export function SessionCard({
  index,
  name,
  exerciseCount,
  weekdaysLabel,
  onPress,
}: Props) {
  return (
    <Card
      onPress={onPress}
      accessibilityLabel={`Session ${name}`}
      style={styles.card}
    >
      <View style={styles.row}>
        <View style={styles.indexWell}>
          <Text style={styles.index}>{String(index + 1).padStart(2, "0")}</Text>
        </View>
        <View style={styles.copy}>
          <Text variant="eyebrow">Session</Text>
          <Text style={styles.title} numberOfLines={1}>
            {name}
          </Text>
          <View style={styles.meta}>
            <Pill
              label={
                exerciseCount === 0
                  ? "No exercises"
                  : `${exerciseCount} exercise${exerciseCount === 1 ? "" : "s"}`
              }
            />
            {weekdaysLabel ? (
              <Pill label={weekdaysLabel} tone="accent" />
            ) : (
              <Pill label="Rotation only" />
            )}
          </View>
        </View>
        <Icon name={icons.chevronRight} size={14} tone="muted" />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  indexWell: {
    width: 52,
    height: 52,
    borderRadius: radius.sm,
    borderCurve: "continuous",
    backgroundColor: colors.surfaceRaised,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  index: {
    fontFamily: typography.family.bold,
    fontSize: 18,
    color: colors.text,
    fontVariant: ["tabular-nums"],
  },
  copy: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  title: {
    fontFamily: typography.family.semibold,
    fontSize: 17,
    color: colors.text,
  },
  meta: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
    marginTop: spacing.xxs,
  },
});
