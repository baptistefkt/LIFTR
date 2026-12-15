import { StyleSheet, View } from "react-native";
import { Card } from "@/components/card";
import { ExerciseThumb } from "@/components/exercise-thumb";
import { Icon, icons } from "@/components/icon";
import { Text } from "@/components/text";
import { formatPrescription, formatRest } from "@/lib/format";
import type { WorkoutExercise } from "@/db/repositories";
import { exerciseDisplayName } from "@/i18n/display";
import { useT } from "@/providers/i18n-provider";
import { type ColorTokens } from "@/providers/theme-provider";
import { radius, spacing, typography, useThemedStyles } from "@/theme";

type Props = {
  index: number;
  item: WorkoutExercise;
  onPress: () => void;
};

/**
 * Exercise tile — index → name + metrics → thumb → chevron.
 * Thumb slot is always reserved so cards share the same height.
 */
export function ExerciseCard({ index, item, onPress }: Props) {
  const t = useT();
  const styles = useThemedStyles(createStyles);
  const name = item.exercise_name
    ? exerciseDisplayName(item.exercise_name)
    : t("common.exercise");
  const metrics = [
    formatPrescription(item),
    formatRest(item.rest_sec),
  ];

  return (
    <Card
      tone="default"
      onPress={onPress}
      accessibilityLabel={t("exerciseCard.editA11y", { name })}
      style={styles.card}
    >
      <View style={styles.row}>
        <View style={styles.indexDot}>
          <Text style={styles.index}>{index + 1}</Text>
        </View>

        <View style={styles.copy}>
          <Text style={styles.title} numberOfLines={1}>
            {name}
          </Text>
          <View style={styles.strip}>
            {metrics.map((label) => (
              <View key={label} style={styles.metric}>
                <Text style={styles.metricText} numberOfLines={1}>
                  {label}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <ExerciseThumb name={item.exercise_name} accessibilityLabel={name} />

        <Icon name={icons.chevronRight} size={14} tone="muted" />
      </View>
    </Card>
  );
}

function createStyles(colors: ColorTokens) {
  return {
    card: {
      borderRadius: radius.md,
      paddingVertical: spacing.sm,
    },
    row: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      gap: spacing.sm,
    },
    indexDot: {
      width: 28,
      height: 28,
      borderRadius: radius.full,
      backgroundColor: colors.surfaceRaised,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.hairlineStrong,
      alignItems: "center" as const,
      justifyContent: "center" as const,
    },
    index: {
      fontFamily: typography.family.bold,
      fontSize: typography.size.caption,
      color: colors.textSecondary,
      fontVariant: ["tabular-nums"] as const,
    },
    copy: {
      flex: 1,
      gap: spacing.xs,
      minWidth: 0,
      justifyContent: "center" as const,
    },
    title: {
      fontFamily: typography.family.semibold,
      fontSize: typography.size.body,
      color: colors.text,
    },
    strip: {
      flexDirection: "row" as const,
      flexWrap: "wrap" as const,
      gap: spacing.xs,
    },
    metric: {
      paddingHorizontal: spacing.sm,
      paddingVertical: 4,
      borderRadius: radius.sm,
      backgroundColor: colors.bg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.hairlineStrong,
    },
    metricText: {
      fontFamily: typography.family.medium,
      fontSize: typography.size.caption,
      color: colors.textSecondary,
    },
  };
}
