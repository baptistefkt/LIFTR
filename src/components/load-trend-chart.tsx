import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { LineChart } from "react-native-gifted-charts";
import { Text } from "@/components/text";
import { EmptyState } from "@/components/empty-state";
import { icons } from "@/components/icon";
import { Stack } from "@/components/stack";
import type { LoadTrendPoint } from "@/db/repositories";
import { colors, radius, spacing, typography } from "@/theme";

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
  const { width } = useWindowDimensions();

  if (exercises.length === 0) {
    return (
      <EmptyState
        icon={icons.dumbbell}
        title="No load trends yet"
        body="Log weighted sets and trends will show up here."
      />
    );
  }

  const chartWidth = Math.max(280, width - spacing.md * 4);
  const values = points.map((point) => point.loadKg);
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 1;
  const pad = Math.max((max - min) * 0.15, 2.5);

  return (
    <View style={styles.card}>
      <Text variant="label" style={styles.heading}>
        Load trend
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {exercises.map((exercise) => {
          const selected = exercise.exercise_id === selectedId;
          return (
            <Pressable
              key={exercise.exercise_id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onSelect(exercise.exercise_id)}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text
                variant="caption"
                style={selected ? styles.chipTextSelected : undefined}
                numberOfLines={1}
              >
                {exercise.exercise_name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {points.length < 2 ? (
        <Stack gap="xs" style={styles.emptyTrend}>
          <Text variant="bodySecondary">
            Need at least two sessions of this lift to draw a trend.
          </Text>
        </Stack>
      ) : (
        <LineChart
          data={points.map((point) => ({
            value: point.loadKg,
            label: point.label,
            dataPointText: String(point.loadKg),
          }))}
          width={chartWidth}
          height={160}
          spacing={Math.max(36, chartWidth / Math.max(points.length, 1))}
          initialSpacing={12}
          color={colors.primary}
          thickness={3}
          startFillColor={colors.primary}
          endFillColor={colors.bgElevated}
          startOpacity={0.25}
          endOpacity={0.02}
          areaChart
          hideDataPoints={false}
          dataPointsColor={colors.primary}
          dataPointsRadius={4}
          textColor={colors.textMuted}
          textFontSize={typography.size.xs}
          textShiftY={-8}
          yAxisThickness={0}
          xAxisThickness={StyleSheet.hairlineWidth}
          xAxisColor={colors.border}
          rulesColor={colors.border}
          yAxisTextStyle={styles.axis}
          xAxisLabelTextStyle={styles.axis}
          noOfSections={4}
          yAxisOffset={Math.max(0, min - pad)}
          maxValue={max + pad}
          isAnimated
          animationDuration={500}
          curved
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.lg,
    borderCurve: "continuous",
    padding: spacing.md,
    overflow: "hidden",
  },
  heading: {
    marginBottom: spacing.sm,
  },
  chips: {
    gap: spacing.xs,
    paddingBottom: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs + 2,
    borderRadius: radius.full,
    backgroundColor: colors.bgMuted,
    maxWidth: 160,
  },
  chipSelected: {
    backgroundColor: colors.primary,
  },
  chipTextSelected: {
    color: colors.primaryText,
    fontWeight: typography.weight.semibold,
  },
  emptyTrend: {
    paddingVertical: spacing.md,
  },
  axis: {
    color: colors.textMuted,
    fontSize: typography.size.xs,
  },
});
