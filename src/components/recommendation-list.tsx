import { useState } from "react";
import { StyleSheet, View } from "react-native";
import * as Haptics from "@/lib/haptics";
import { Stack } from "@/components/stack";
import { Button } from "@/components/button";
import { TextField } from "@/components/text-field";
import { Text } from "@/components/text";
import { Card } from "@/components/card";
import { Icon, icons } from "@/components/icon";
import { IconWell } from "@/components/icon-well";
import {
  updateRecommendationStatus,
  type Recommendation,
} from "@/db/repositories";
import { roundLoad } from "@/domain/load";
import { exerciseDisplayName, progressionReasonText } from "@/i18n/display";
import { useT } from "@/providers/i18n-provider";
import { type ColorTokens } from "@/providers/theme-provider";
import { radius, spacing, typography, useThemedStyles } from "@/theme";

type Props = {
  items: Recommendation[];
  onChanged: () => Promise<void> | void;
};

function unit(field: Recommendation["field"]) {
  if (field === "loadKg") return " kg";
  if (field === "targetDurationSec") return " s";
  return "";
}

function formatNumber(value: number) {
  return Number.isInteger(value)
    ? String(value)
    : String(Math.round(value * 10) / 10);
}

function fieldLabelKey(field: Recommendation["field"]) {
  switch (field) {
    case "loadKg":
      return "recommendations.fieldLoadKg";
    case "targetReps":
      return "recommendations.fieldTargetReps";
    case "targetDurationSec":
      return "recommendations.fieldTargetDurationSec";
    case "sets":
      return "recommendations.fieldSets";
  }
}

export function RecommendationList({ items, onChanged }: Props) {
  const t = useT();
  const styles = useThemedStyles(createStyles);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function apply(
    id: string,
    status: Recommendation["status"],
    proposedValue?: number,
  ) {
    if (saving) return;
    setSaving(true);
    try {
      await updateRecommendationStatus(id, status, proposedValue);
      if (status === "accepted" || status === "edited") {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      }
      setEditingId(null);
      setError(null);
      await onChanged();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack gap="sm">
      {items.map((rec) => {
        const suffix = unit(rec.field);
        return (
          <Card key={rec.id} style={styles.card}>
            <Stack gap="md">
              <View style={styles.header}>
                <IconWell icon={icons.sparkles} tone="accent" />
                <View style={styles.headerCopy}>
                  <Text style={styles.exercise} numberOfLines={1}>
                    {rec.exercise_name
                      ? exerciseDisplayName(rec.exercise_name)
                      : t("common.exercise")}
                  </Text>
                  <Text variant="caption" numberOfLines={2}>
                    {t(fieldLabelKey(rec.field))} ·{" "}
                    {progressionReasonText(rec.reason)}
                  </Text>
                </View>
              </View>

              <View style={styles.diff}>
                <View style={styles.diffBlock}>
                  <Text variant="caption">{t("recommendations.current")}</Text>
                  <Text style={[styles.diffValue, styles.current]} tabular>
                    {formatNumber(rec.current_value)}
                    {suffix}
                  </Text>
                </View>
                <Icon name={icons.arrowRight} size={16} tone="accent" />
                <View style={[styles.diffBlock, styles.diffProposed]}>
                  <Text variant="caption" style={styles.proposedLabel}>
                    {t("recommendations.suggested")}
                  </Text>
                  <Text style={[styles.diffValue, styles.proposed]} tabular>
                    {formatNumber(rec.proposed_value)}
                    {suffix}
                  </Text>
                </View>
              </View>

              {editingId === rec.id ? (
                <Stack gap="sm">
                  <TextField
                    label={t("recommendations.newValue")}
                    keyboardType="decimal-pad"
                    value={draft}
                    onChangeText={setDraft}
                    error={error}
                    autoFocus
                  />
                  <View style={styles.actions}>
                    <Button
                      style={styles.action}
                      label={t("common.save")}
                      loading={saving}
                      onPress={() => {
                        const value = Number(draft);
                        if (
                          draft.trim() === "" ||
                          Number.isNaN(value) ||
                          value < 0
                        ) {
                          setError(t("recommendations.invalidNumber"));
                          return;
                        }
                        const next =
                          rec.field === "loadKg" ? roundLoad(value) : value;
                        void apply(rec.id, "edited", next);
                      }}
                    />
                    <Button
                      style={styles.action}
                      variant="tertiary"
                      label={t("common.cancel")}
                      onPress={() => {
                        setEditingId(null);
                        setError(null);
                      }}
                    />
                  </View>
                </Stack>
              ) : (
                <View style={styles.actions}>
                  <Button
                    style={styles.action}
                    label={t("recommendations.accept")}
                    disabled={saving}
                    onPress={() => {
                      void apply(rec.id, "accepted");
                    }}
                  />
                  <Button
                    style={styles.action}
                    variant="secondary"
                    label={t("recommendations.edit")}
                    disabled={saving}
                    onPress={() => {
                      setEditingId(rec.id);
                      setDraft(String(rec.proposed_value));
                      setError(null);
                    }}
                  />
                  <Button
                    style={styles.action}
                    variant="tertiary"
                    label={t("recommendations.reject")}
                    disabled={saving}
                    onPress={() => {
                      void apply(rec.id, "rejected");
                    }}
                  />
                </View>
              )}
            </Stack>
          </Card>
        );
      })}
    </Stack>
  );
}

function createStyles(colors: ColorTokens) {
  return {
  card: {
    borderColor: colors.accentBorder,
  },
  header: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing.sm,
  },
  headerCopy: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  exercise: {
    fontFamily: typography.family.semibold,
    fontSize: typography.size.body,
  },
  diff: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing.md,
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.md,
    borderCurve: "continuous" as const,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
    padding: spacing.md,
  },
  diffBlock: {
    flex: 1,
    gap: 2,
  },
  diffProposed: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    marginHorizontal: -spacing.sm,
    marginVertical: -spacing.xs,
    borderRadius: radius.sm,
    backgroundColor: colors.accentSoft,
  },
  diffValue: {
    fontFamily: typography.family.extrabold,
    fontSize: typography.size.title,
  },
  current: {
    color: colors.textMuted,
    textDecorationLine: "line-through" as const,
  },
  proposedLabel: {
    color: colors.accent,
  },
  proposed: {
    color: colors.accent,
  },
  actions: {
    flexDirection: "row" as const,
    gap: spacing.sm,
  },
  action: {
    flex: 1,
    paddingHorizontal: spacing.xs,
  },
  };
}
