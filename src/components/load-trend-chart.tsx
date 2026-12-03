import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { LineChart } from "react-native-gifted-charts";
import { Text } from "@/components/text";
import { Card } from "@/components/card";
import { Chip } from "@/components/chip";
import { EmptyState } from "@/components/empty-state";
import { icons } from "@/components/icon";
import type { LoadTrendPoint } from "@/db/repositories";
import { exerciseDisplayName } from "@/i18n/display";
import { useT } from "@/providers/i18n-provider";
import { colors, spacing, typography } from "@/theme";

type ExerciseOption = {
  exercise_id: string;
  exercise_name: string;
};

type Props = {
  exercises: ExerciseOption[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  points: LoadTrendPoint[];
};

export function LoadTrendChart({
  exercises,
  selectedId,
  onSelect,
  points,
}: Props) {
  const t = useT();
  const { width } = useWindowDimensions();

  if (exercises.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={icons.dumbbell}
          title={t("progress.loadEmptyTitle")}
          body={t("progress.loadEmptyBody")}
        />
      </Card>
    );
  }

  const chartWidth = Math.max(240, width - spacing.screen * 2 - spacing.md * 2);
  const values = points.map((point) => point.loadKg);
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 1;
  const pad = Math.max((max - min) * 0.15, 2.5);

  return (
    <Card>
      <View style={styles.wrap}>
        <Text variant="caption">{t("progress.loadCaption")}</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {exercises.map((exercise) => (
            <Chip
              key={exercise.exercise_id}
              label={exerciseDisplayName(exercise.exercise_name)}
              selected={exercise.exercise_id === selectedId}
              onPress={() => onSelect(exercise.exercise_id)}
              maxWidth={180}
            />
          ))}
        </ScrollView>

        {points.length < 2 ? (
          <Text variant="bodySecondary" style={styles.emptyTrend}>
            {t("progress.loadNeedTwo")}
          </Text>
        ) : (
          <LineChart
            data={points.map((point) => ({
              value: point.loadKg,
              label: point.label,
              dataPointText: String(point.loadKg),
            }))}
            width={chartWidth}
            height={150}
            spacing={Math.max(36, chartWidth / Math.max(points.length, 1))}
            initialSpacing={12}
            color={colors.accent}
            thickness={2.5}
            startFillColor={colors.accent}
            endFillColor={colors.surface}
            startOpacity={0.2}
            endOpacity={0}
            areaChart
            hideDataPoints={false}
            dataPointsColor={colors.accent}
            dataPointsRadius={4}
            textColor={colors.textSecondary}
            textFontSize={typography.size.eyebrow}
            textShiftY={-8}
            yAxisThickness={0}
            xAxisThickness={0}
            hideRules
            yAxisTextStyle={styles.axis}
            xAxisLabelTextStyle={styles.axis}
            backgroundColor={colors.surface}
            noOfSections={4}
            yAxisOffset={Math.max(0, min - pad)}
            maxValue={max + pad}
            isAnimated
            animationDuration={500}
            curved
          />
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  chips: {
    gap: spacing.xs,
  },
  emptyTrend: {
    paddingVertical: spacing.md,
  },
  axis: {
    color: colors.textMuted,
    fontFamily: typography.family.medium,
    fontSize: typography.size.eyebrow,
  },
});
