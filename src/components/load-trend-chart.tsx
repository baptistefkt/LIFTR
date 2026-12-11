import { ScrollView, useWindowDimensions, View } from "react-native";
import { LineChart } from "react-native-gifted-charts";
import { Text } from "@/components/text";
import { Card } from "@/components/card";
import { Chip } from "@/components/chip";
import { EmptyState } from "@/components/empty-state";
import { icons } from "@/components/icon";
import { SegmentedControl } from "@/components/segmented-control";
import type { MetricTrendKind, MetricTrendPoint } from "@/db/repositories";
import { exerciseDisplayName } from "@/i18n/display";
import { useT } from "@/providers/i18n-provider";
import { useColors, type ColorTokens } from "@/providers/theme-provider";
import { spacing, typography, useThemedStyles } from "@/theme";

type ExerciseOption = {
  exercise_id: string;
  exercise_name: string;
  tracking_mode?: "reps" | "duration";
};

type Props = {
  exercises: ExerciseOption[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  points: MetricTrendPoint[];
  metric: MetricTrendKind;
  onMetricChange: (metric: MetricTrendKind) => void;
};

function formatPointValue(metric: MetricTrendKind, value: number): string {
  if (metric === "reps") {
    return Number.isInteger(value) ? String(value) : value.toFixed(1);
  }
  return String(Math.round(value));
}

export function LoadTrendChart({
  exercises,
  selectedId,
  onSelect,
  points,
  metric,
  onMetricChange,
}: Props) {
  const t = useT();
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const { width } = useWindowDimensions();
  const selected = exercises.find((item) => item.exercise_id === selectedId);
  const metricOptions = (
    [
      { value: "load" as const, label: t("progress.metricLoad") },
      selected?.tracking_mode === "duration"
        ? { value: "duration" as const, label: t("progress.metricDuration") }
        : { value: "reps" as const, label: t("progress.metricReps") },
    ] as const
  ).filter(Boolean);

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
  const values = points.map((point) => point.value);
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 1;
  const pad = Math.max((max - min) * 0.15, metric === "load" ? 2.5 : 1);
  const caption =
    metric === "load"
      ? t("progress.loadCaption")
      : metric === "reps"
        ? t("progress.repsCaption")
        : t("progress.durationCaption");

  return (
    <Card>
      <View style={styles.wrap}>
        <SegmentedControl
          options={metricOptions}
          value={metric}
          onChange={onMetricChange}
        />
        <Text variant="caption">{caption}</Text>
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
              value: point.value,
              label: point.label,
              dataPointText: formatPointValue(metric, point.value),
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

function createStyles(colors: ColorTokens) {
  return {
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
  };
}
