import { View } from "react-native";
import { Card } from "@/components/card";
import { Icon, icons } from "@/components/icon";
import { Pill } from "@/components/pill";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import type { SessionRecap } from "@/db/progress";
import { formatPrValue } from "@/domain/gamification/format";
import { exerciseDisplayName } from "@/i18n/display";
import { useT } from "@/providers/i18n-provider";
import { type ColorTokens } from "@/providers/theme-provider";
import { spacing, useThemedStyles } from "@/theme";

type Props = {
  recap: SessionRecap;
};

/** Quiet end-of-session recap: volume, change vs last time, and new records. */
export function SessionRecapCard({ recap }: Props) {
  const t = useT();
  const styles = useThemedStyles(createStyles);
  const hasVolume = recap.volumeKg > 0;
  if (!hasVolume && recap.prs.length === 0) return null;

  const delta =
    recap.volumeDeltaPct != null ? Math.round(recap.volumeDeltaPct) : null;

  return (
    <Card>
      <Stack gap="md">
        {hasVolume ? (
          <View style={styles.volumeRow}>
            <View style={styles.flex}>
              <Text variant="caption">{t("gamification.recapVolume")}</Text>
              <Text variant="headline" tabular>
                {t("gamification.valueLoad", {
                  value: recap.volumeKg.toLocaleString(),
                })}
              </Text>
            </View>
            {delta != null && delta !== 0 ? (
              <Pill
                tone={delta > 0 ? "accent" : "neutral"}
                label={t("gamification.recapDelta", {
                  delta: `${delta > 0 ? "+" : ""}${delta}`,
                })}
              />
            ) : null}
          </View>
        ) : null}

        {recap.prs.length > 0 ? (
          <Stack gap="xs">
            <View style={styles.prHeader}>
              <Icon name={icons.trophy} size={16} tone="accent" />
              <Text variant="label" style={styles.prTitle}>
                {t("gamification.recapPrs", { count: recap.prs.length })}
              </Text>
            </View>
            {recap.prs.map((pr) => (
              <View key={pr.exerciseId} style={styles.prRow}>
                <Text style={styles.flex} numberOfLines={1}>
                  {exerciseDisplayName(pr.exerciseName)}
                </Text>
                <Text tabular style={styles.prValue}>
                  {formatPrValue(pr.metric, pr.value)}
                </Text>
              </View>
            ))}
          </Stack>
        ) : null}
      </Stack>
    </Card>
  );
}

function createStyles(colors: ColorTokens) {
  return {
  flex: { flex: 1 },
  volumeRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing.sm,
  },
  prHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing.xs,
  },
  prTitle: { color: colors.accent },
  prRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing.sm,
  },
  prValue: { color: colors.accent },
  };
}
