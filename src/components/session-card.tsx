import { StyleSheet, View } from "react-native";
import { Card } from "@/components/card";
import { Icon, icons } from "@/components/icon";
import { IconButton } from "@/components/icon-button";
import { Pill } from "@/components/pill";
import { Text } from "@/components/text";
import { useT } from "@/providers/i18n-provider";
import { colors, radius, spacing, typography } from "@/theme";

type Props = {
  index: number;
  name: string;
  exerciseCount: number;
  /** Formatted estimate like "~45 min", when the session has exercises. */
  estimatedDurationLabel?: string | null;
  /** Weekly day label, "Needs schedule", or null for rotation programs. */
  scheduleLabel?: string | null;
  scheduleTone?: "accent" | "neutral" | "warning" | "danger";
  onPress: () => void;
  /** Shows a play button that starts this session without opening it. */
  onStart?: () => void;
};

/** Session tile with a square index badge — reads as a workout day, not a program. */
export function SessionCard({
  index,
  name,
  exerciseCount,
  estimatedDurationLabel,
  scheduleLabel,
  scheduleTone = "accent",
  onPress,
  onStart,
}: Props) {
  const t = useT();
  return (
    <Card
      onPress={onPress}
      accessibilityLabel={t("sessionCard.a11y", { name })}
      style={styles.card}
    >
      <View style={styles.row}>
        <View style={styles.indexWell}>
          <Text style={styles.index}>{String(index + 1).padStart(2, "0")}</Text>
        </View>
        <View style={styles.copy}>
          <Text style={styles.title} numberOfLines={1}>
            {name}
          </Text>
          <View style={styles.meta}>
            <Pill
              label={
                exerciseCount === 0
                  ? t("sessionEdit.noExercises")
                  : t("sessionEdit.exerciseCount", { count: exerciseCount })
              }
            />
            {estimatedDurationLabel ? (
              <Pill label={estimatedDurationLabel} />
            ) : null}
            {scheduleLabel ? (
              <Pill label={scheduleLabel} tone={scheduleTone} />
            ) : null}
          </View>
        </View>
        {onStart ? (
          <IconButton
            icon={icons.play}
            label={t("sessionCard.startA11y", { name })}
            variant="accent"
            size={16}
            onPress={onStart}
          />
        ) : (
          <Icon name={icons.chevronRight} size={14} tone="muted" />
        )}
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
    fontSize: typography.size.heading,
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
    fontSize: typography.size.heading,
    color: colors.text,
  },
  meta: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
    marginTop: spacing.xxs,
  },
});
