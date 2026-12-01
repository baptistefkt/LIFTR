import { StyleSheet, useWindowDimensions, View } from "react-native";
import { BarChart } from "react-native-gifted-charts";
import { Text } from "@/components/text";
import { EmptyState } from "@/components/empty-state";
import { icons } from "@/components/icon";
import type { WeeklyVolumePoint } from "@/db/repositories";
import { colors, radius, spacing, typography } from "@/theme";

type Props = {
  data: WeeklyVolumePoint[];
};

export function VolumeChart({ data }: Props) {
  const { width } = useWindowDimensions();
  const hasData = data.some((point) => point.volume > 0);

  if (!hasData) {
    return (
      <EmptyState
        icon={icons.chart}
        title="No volume yet"
        body="Complete a few workouts to unlock weekly training volume."
      />
    );
  }

  const chartWidth = Math.max(280, width - spacing.md * 4);
  const barData = data.map((point) => ({
    value: point.volume,
    label: point.label,
    frontColor: colors.primary,
    topLabelComponent: () =>
      point.volume > 0 ? (
        <Text variant="caption" style={styles.topLabel}>
          {formatCompact(point.volume)}
        </Text>
      ) : null,
  }));

  return (
    <View style={styles.card}>
      <Text variant="label" style={styles.heading}>
        Weekly volume (kg × reps)
      </Text>
      <BarChart
        data={barData}
        width={chartWidth}
        height={160}
        barWidth={22}
        spacing={18}
        initialSpacing={8}
        endSpacing={8}
        noOfSections={4}
        maxValue={Math.max(...data.map((d) => d.volume), 1) * 1.15}
        yAxisThickness={0}
        xAxisThickness={StyleSheet.hairlineWidth}
        xAxisColor={colors.border}
        yAxisTextStyle={styles.axis}
        xAxisLabelTextStyle={styles.axis}
        rulesColor={colors.border}
        rulesType="solid"
        backgroundColor={colors.bgElevated}
        isAnimated
        animationDuration={500}
        roundedTop
        roundedBottom
      />
    </View>
  );
}

function formatCompact(value: number) {
  if (value >= 1000) return `${Math.round(value / 100) / 10}k`;
  return String(value);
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
  axis: {
    color: colors.textMuted,
    fontSize: typography.size.xs,
  },
  topLabel: {
    color: colors.textMuted,
    marginBottom: 2,
  },
});
