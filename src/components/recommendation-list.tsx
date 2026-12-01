import { useState } from "react";
import { StyleSheet, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Stack } from "@/components/stack";
import { Button } from "@/components/button";
import { TextField } from "@/components/text-field";
import { Text } from "@/components/text";
import { Icon, icons } from "@/components/icon";
import {
  updateRecommendationStatus,
  type Recommendation,
} from "@/db/repositories";
import { colors, radius, spacing, typography } from "@/theme";

type Props = {
  items: Recommendation[];
  onChanged: () => Promise<void> | void;
};

const FIELD_LABEL: Record<Recommendation["field"], string> = {
  loadKg: "Load",
  targetReps: "Reps",
  targetDurationSec: "Duration",
  sets: "Sets",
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

export function RecommendationList({ items, onChanged }: Props) {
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
    <Stack gap="md">
      {items.map((rec) => {
        const suffix = unit(rec.field);
        return (
          <View key={rec.id} style={styles.card}>
            <Stack gap="sm">
              <Stack horizontal gap="sm" style={styles.header}>
                <View style={styles.iconWell}>
                  <Icon name={icons.sparkles} size={16} color={colors.primary} />
                </View>
                <View style={styles.headerCopy}>
                  <Text style={styles.exercise} numberOfLines={1}>
                    {rec.exercise_name ?? "Exercise"}
                  </Text>
                  <Text variant="caption">
                    {FIELD_LABEL[rec.field]} · {rec.reason}
                  </Text>
                </View>
              </Stack>

              <Stack horizontal gap="md" style={styles.diff}>
                <View style={styles.diffBlock}>
                  <Text variant="caption">Current</Text>
                  <Text style={styles.diffValue}>
                    {formatNumber(rec.current_value)}
                    {suffix}
                  </Text>
                </View>
                <Icon
                  name={icons.chevronRight}
                  size={16}
                  color={colors.textMuted}
                />
                <View style={styles.diffBlock}>
                  <Text variant="caption">Suggested</Text>
                  <Text style={[styles.diffValue, styles.proposed]}>
                    {formatNumber(rec.proposed_value)}
                    {suffix}
                  </Text>
                </View>
              </Stack>

              {editingId === rec.id ? (
                <Stack gap="xs">
                  <TextField
                    label="New value"
                    keyboardType="decimal-pad"
                    value={draft}
                    onChangeText={setDraft}
                    error={error}
                  />
                  <Stack horizontal gap="xs">
                    <Button
                      style={styles.flex}
                      size="compact"
                      label="Save"
                      loading={saving}
                      onPress={() => {
                        const value = Number(draft);
                        if (
                          draft.trim() === "" ||
                          Number.isNaN(value) ||
                          value < 0
                        ) {
                          setError("Enter a number that is zero or greater.");
                          return;
                        }
                        void apply(rec.id, "edited", value);
                      }}
                    />
                    <Button
                      style={styles.flex}
                      size="compact"
                      variant="ghost"
                      label="Cancel"
                      onPress={() => {
                        setEditingId(null);
                        setError(null);
                      }}
                    />
                  </Stack>
                </Stack>
              ) : (
                <Stack horizontal gap="xs">
                  <Button
                    style={styles.flex}
                    size="compact"
                    label="Accept"
                    disabled={saving}
                    onPress={() => {
                      void apply(rec.id, "accepted");
                    }}
                  />
                  <Button
                    style={styles.flex}
                    size="compact"
                    variant="secondary"
                    label="Edit"
                    disabled={saving}
                    onPress={() => {
                      setEditingId(rec.id);
                      setDraft(String(rec.proposed_value));
                      setError(null);
                    }}
                  />
                  <Button
                    style={styles.flex}
                    size="compact"
                    variant="ghost"
                    label="Reject"
                    disabled={saving}
                    onPress={() => {
                      void apply(rec.id, "rejected");
                    }}
                  />
                </Stack>
              )}
            </Stack>
          </View>
        );
      })}
    </Stack>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.lg,
    borderCurve: "continuous",
    padding: spacing.md,
  },
  header: {
    alignItems: "flex-start",
  },
  iconWell: {
    width: spacing.xl,
    height: spacing.xl,
    borderRadius: radius.md,
    backgroundColor: colors.bgMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  headerCopy: {
    flex: 1,
    gap: spacing.xxs,
    minWidth: 0,
  },
  exercise: {
    fontWeight: typography.weight.semibold,
  },
  diff: {
    backgroundColor: colors.bgMuted,
    borderRadius: radius.md,
    borderCurve: "continuous",
    padding: spacing.sm,
    justifyContent: "space-between",
  },
  diffBlock: {
    flex: 1,
    gap: 2,
  },
  diffValue: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
  },
  proposed: {
    color: colors.primary,
  },
  flex: {
    flex: 1,
  },
});
