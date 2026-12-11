import { ScrollView, StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { Sheet } from "@/components/sheet";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import type { WorkoutComparison } from "@/db/repositories";
import { exerciseDisplayName } from "@/i18n/display";
import { formatWhen } from "@/lib/format";
import { useT } from "@/providers/i18n-provider";
import { type ColorTokens } from "@/providers/theme-provider";
import { spacing, typography, useThemedStyles } from "@/theme";

type Props = {
  comparison: WorkoutComparison | null;
  onDismiss: () => void;
};

function formatDelta(actual: number | null, target: number | null): string {
  if (actual == null || target == null) return "—";
  const delta = actual - target;
  if (delta === 0) return "0";
  return delta > 0 ? `+${delta}` : String(delta);
}

export function WorkoutComparisonSheet({ comparison, onDismiss }: Props) {
  const t = useT();
  const styles = useThemedStyles(createStyles);
  const visible = comparison != null;

  const grouped = (() => {
    if (!comparison) return [];
    const map = new Map<
      string,
      {
        name: string;
        trackingMode: "reps" | "duration";
        sets: WorkoutComparison["sets"];
      }
    >();
    for (const set of comparison.sets) {
      const key = `${set.exerciseName}:${set.trackingMode}`;
      const existing = map.get(key);
      if (existing) {
        existing.sets.push(set);
      } else {
        map.set(key, {
          name: set.exerciseName,
          trackingMode: set.trackingMode,
          sets: [set],
        });
      }
    }
    return [...map.values()];
  })();

  return (
    <Sheet visible={visible} onDismiss={onDismiss} size="half">
      {comparison ? (
        <Stack gap="md">
          <Stack gap="xxs">
            <Text variant="eyebrow">{t("progress.comparisonEyebrow")}</Text>
            <Text variant="title">
              {comparison.sessionName ?? t("common.workout")}
            </Text>
            <Text variant="bodySecondary">
              {comparison.completedAt
                ? formatWhen(comparison.completedAt)
                : t("progress.comparisonIncomplete")}
            </Text>
          </Stack>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {grouped.length === 0 ? (
              <Text variant="bodySecondary">{t("progress.comparisonEmpty")}</Text>
            ) : (
              grouped.map((group) => {
                const completed = group.sets.filter(
                  (set) => set.status === "completed",
                );
                const plannedSets = group.sets.length;
                const actualSets = completed.length;
                const avgTarget =
                  group.trackingMode === "duration"
                    ? average(
                        completed.map(
                          (set) =>
                            set.targetDurationSec ?? set.actualDurationSec ?? 0,
                        ),
                      )
                    : average(
                        completed.map(
                          (set) => set.targetReps ?? set.actualReps ?? 0,
                        ),
                      );
                const avgActual =
                  group.trackingMode === "duration"
                    ? average(
                        completed.map(
                          (set) =>
                            set.actualDurationSec ?? set.targetDurationSec ?? 0,
                        ),
                      )
                    : average(
                        completed.map(
                          (set) => set.actualReps ?? set.targetReps ?? 0,
                        ),
                      );
                const load =
                  completed.find((set) => set.loadKg != null)?.loadKg ?? null;

                return (
                  <View key={`${group.name}:${group.trackingMode}`} style={styles.block}>
                    <Text variant="label">
                      {exerciseDisplayName(group.name)}
                    </Text>
                    <Text variant="caption">
                      {t("progress.comparisonSets", {
                        actual: actualSets,
                        planned: plannedSets,
                      })}
                      {" · "}
                      {group.trackingMode === "duration"
                        ? t("progress.comparisonDurationDelta", {
                            delta: formatDelta(
                              Math.round(avgActual),
                              Math.round(avgTarget),
                            ),
                          })
                        : t("progress.comparisonRepsDelta", {
                            delta: formatDelta(
                              Math.round(avgActual * 10) / 10,
                              Math.round(avgTarget * 10) / 10,
                            ),
                          })}
                      {load != null
                        ? ` · ${t("progress.comparisonLoad", { load })}`
                        : ""}
                    </Text>
                    <View style={styles.setList}>
                      {group.sets.map((set) => {
                        const planned =
                          group.trackingMode === "duration"
                            ? set.targetDurationSec != null
                              ? `${set.targetDurationSec}s`
                              : "—"
                            : set.targetReps != null
                              ? String(set.targetReps)
                              : "—";
                        const actual =
                          set.status === "skipped"
                            ? t("progress.comparisonSkipped")
                            : set.status !== "completed"
                              ? set.status
                              : group.trackingMode === "duration"
                                ? set.actualDurationSec != null
                                  ? `${set.actualDurationSec}s`
                                  : "—"
                                : set.actualReps != null
                                  ? String(set.actualReps)
                                  : "—";
                        return (
                          <View
                            key={`${group.name}-${set.setNumber}`}
                            style={styles.setRow}
                          >
                            <Text variant="caption" style={styles.setLabel}>
                              {t("progress.comparisonSet", {
                                n: set.setNumber,
                              })}
                            </Text>
                            <Text variant="caption" tabular>
                              {planned} → {actual}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>

          <Button
            label={t("common.done")}
            variant="secondary"
            onPress={onDismiss}
          />
        </Stack>
      ) : null}
    </Sheet>
  );
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function createStyles(colors: ColorTokens) {
  return {
  scroll: {
    maxHeight: 320,
  },
  scrollContent: {
    gap: spacing.md,
  },
  block: {
    gap: spacing.xxs,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
  },
  setList: {
    marginTop: spacing.xs,
    gap: 4,
  },
  setRow: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    gap: spacing.sm,
  },
  setLabel: {
    color: colors.textMuted,
    fontFamily: typography.family.medium,
  },
  };
}
