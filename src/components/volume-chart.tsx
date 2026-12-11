import { useWindowDimensions, View } from "react-native";
import { BarChart } from "react-native-gifted-charts";
import { Text } from "@/components/text";
import { Card } from "@/components/card";
import { EmptyState } from "@/components/empty-state";
import { icons } from "@/components/icon";
import type { WeeklyVolumePoint } from "@/db/repositories";
import { useT } from "@/providers/i18n-provider";
import { useColors, type ColorTokens } from "@/providers/theme-provider";
import { spacing, typography, useThemedStyles } from "@/theme";

type Props = {
  data: WeeklyVolumePoint[];
};

/**
 * Height of the vertical date column after -90° rotation.
 * Keep this under gifted-charts' ~60px x-axis gutter so labels sit
 * under the bars (the chart's negative marginBottom pulls this row up).
 */
const LABEL_ROW_HEIGHT = 44;

export function VolumeChart({ data }: Props) {
  const t = useT();
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const { width } = useWindowDimensions();
  const hasData = data.some((point) => point.volume > 0);

  if (!hasData) {
    return (
      <Card>
        <EmptyState
          icon={icons.chart}
          title={t("progress.volumeEmptyTitle")}
          body={t("progress.volumeEmptyBody")}
        />
      </Card>
    );
  }

  const chartWidth = Math.max(240, width - spacing.screen * 2 - spacing.md * 2);
  const barWidth = Math.min(28, Math.floor(chartWidth / (data.length * 2)));
  const gap = Math.max(
    8,
    Math.floor((chartWidth - barWidth * data.length) / (data.length + 1)),
  );
  const edge = gap / 2;
  const lastIndex = data.length - 1;
  const barData = data.map((point, index) => ({
    value: point.volume,
    // Built-in labels stay empty — we own the axis row below.
    label: "",
    // Current week is the one that matters; past weeks recede.
    frontColor: index === lastIndex ? colors.accent : colors.surfacePressed,
    topLabelComponent: () =>
      index === lastIndex && point.volume > 0 ? (
        <Text variant="caption" tabular style={styles.topLabel}>
          {formatCompact(point.volume)}
        </Text>
      ) : null,
  }));

  return (
    <Card>
      <View style={styles.wrap}>
        <Text variant="caption" style={styles.heading}>
          {t("progress.volumeHeading")}
        </Text>
        <BarChart
          data={barData}
          width={chartWidth}
          height={150}
          barWidth={barWidth}
          spacing={gap}
          initialSpacing={edge}
          endSpacing={edge}
          maxValue={Math.max(...data.map((d) => d.volume), 1) * 1.2}
          hideRules
          hideYAxisText
          yAxisThickness={0}
          yAxisLabelWidth={0}
          xAxisThickness={0}
          // 0 so the chart's sibling margin pulls our label row into its gutter
          // instead of leaving a dead band under the bars.
          xAxisLabelsHeight={0}
          backgroundColor={colors.surface}
          barBorderRadius={6}
          isAnimated
          animationDuration={500}
          disableScroll
        />
        {/*
          Same horizontal rhythm as the bars: edge inset, then
          barWidth + gap per column, so each date centers under its bar.
        */}
        <View style={[styles.labelRow, { paddingLeft: edge }]}>
          {data.map((point) => (
            <View
              key={point.weekStart}
              style={[styles.labelCell, { width: barWidth, marginRight: gap }]}
            >
              <Text style={styles.axis} numberOfLines={1}>
                {point.label}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </Card>
  );
}

function formatCompact(value: number) {
  if (value >= 1000) return `${Math.round(value / 100) / 10}k`;
  return String(value);
}

function createStyles(colors: ColorTokens) {
  return {
  wrap: {
    gap: 0,
  },
  heading: {
    marginBottom: spacing.xs,
  },
  labelRow: {
    flexDirection: "row" as const,
    height: LABEL_ROW_HEIGHT,
    // Chart marginBottom is negative; this keeps rotated glyphs from clipping
    // against the next card section while staying under the bars.
    marginBottom: spacing.xs,
  },
  labelCell: {
    height: LABEL_ROW_HEIGHT,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  axis: {
    color: colors.textMuted,
    fontFamily: typography.family.medium,
    fontSize: typography.size.eyebrow,
    lineHeight: typography.size.eyebrow,
    width: LABEL_ROW_HEIGHT,
    textAlign: "center" as const,
    transform: [{ rotate: "-90deg" }],
  },
  topLabel: {
    color: colors.text,
    marginBottom: 2,
  },
  };
}
