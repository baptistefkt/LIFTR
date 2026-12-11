import { useCallback, useMemo, useRef, useState } from "react";
import type { ColorTokens } from "@/providers/theme-provider";
import { View } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import * as Haptics from "@/lib/haptics";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { ListRow } from "@/components/list-row";
import { EmptyState } from "@/components/empty-state";
import { Icon, icons } from "@/components/icon";
import { SectionHeader } from "@/components/section-header";
import {
  WARMUP_PRESETS,
  estimateWarmupPresetDurationSec,
  type WarmupPresetId,
} from "@/data/warmup-library";
import { warmupPrescriptionFor } from "@/lib/exercise-defaults";
import { formatEstimatedDuration } from "@/lib/format";
import { showDialog } from "@/lib/dialog";
import {
  addWorkoutExercise,
  applyWarmupPreset,
  deleteWorkoutExercise,
  listWarmupExercises,
  listWorkoutExercises,
  type Exercise,
} from "@/db/repositories";
import { useThemedStyles, radius, spacing } from "@/theme";
import { exerciseDisplayName } from "@/i18n/display";
import { useT } from "@/providers/i18n-provider";

/** Workout-exercise ids currently on the warm-up block, keyed by exercise id. */
type SelectedMap = Record<string, string[]>;

export default function WarmupLibraryScreen() {
  const styles = useThemedStyles(createStyles);
  const t = useT();
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [selected, setSelected] = useState<SelectedMap>({});
  const [initialSelected, setInitialSelected] = useState<SelectedMap>({});
  const [warmupCount, setWarmupCount] = useState(0);
  const [applyingPreset, setApplyingPreset] = useState(false);
  const selectedRef = useRef<SelectedMap>({});
  const busyRef = useRef(new Set<string>());

  const reload = useCallback(async () => {
    if (!sessionId) return;
    const [catalog, rows] = await Promise.all([
      listWarmupExercises(),
      listWorkoutExercises(sessionId),
    ]);
    setExercises(catalog);
    const warmupRows = rows.filter((row) => row.section === "warmup");
    setWarmupCount(warmupRows.length);
    const map: SelectedMap = {};
    for (const row of warmupRows) {
      const list = map[row.exercise_id] ?? [];
      list.push(row.id);
      map[row.exercise_id] = list;
    }
    selectedRef.current = map;
    setSelected(map);
    setInitialSelected(map);
  }, [sessionId]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const toggleExercise = useCallback(
    async (exercise: Pick<Exercise, "id" | "name">) => {
      if (!sessionId || busyRef.current.has(exercise.id)) return;
      busyRef.current.add(exercise.id);
      try {
        const currentIds = selectedRef.current[exercise.id] ?? [];
        if (currentIds.length > 0) {
          const removedId = currentIds[currentIds.length - 1];
          await deleteWorkoutExercise(removedId);
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          const nextIds = (selectedRef.current[exercise.id] ?? []).filter(
            (id) => id !== removedId,
          );
          const nextSelected = { ...selectedRef.current };
          if (nextIds.length === 0) delete nextSelected[exercise.id];
          else nextSelected[exercise.id] = nextIds;
          selectedRef.current = nextSelected;
          setSelected(nextSelected);
          setWarmupCount((count) => Math.max(0, count - 1));
          return;
        }

        const defaults = warmupPrescriptionFor(exercise.name);
        const workoutExerciseId = await addWorkoutExercise({
          sessionId,
          exerciseId: exercise.id,
          trackingMode: "duration",
          sets: defaults.sets,
          targetDurationSec: defaults.targetDurationSec,
          restSec: defaults.restSec,
          section: "warmup",
        });
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        const nextSelected = {
          ...selectedRef.current,
          [exercise.id]: [
            ...(selectedRef.current[exercise.id] ?? []),
            workoutExerciseId,
          ],
        };
        selectedRef.current = nextSelected;
        setSelected(nextSelected);
        setWarmupCount((count) => count + 1);
      } finally {
        busyRef.current.delete(exercise.id);
      }
    },
    [sessionId],
  );

  const runPreset = useCallback(
    async (presetId: WarmupPresetId) => {
      if (!sessionId || applyingPreset) return;
      setApplyingPreset(true);
      try {
        await applyWarmupPreset(sessionId, presetId);
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        await reload();
        router.back();
      } finally {
        setApplyingPreset(false);
      }
    },
    [sessionId, applyingPreset, reload],
  );

  const confirmPreset = useCallback(
    (presetId: WarmupPresetId) => {
      const name = t(`sessionEdit.warmupPresets.${presetId}`);
      if (warmupCount === 0) {
        void runPreset(presetId);
        return;
      }
      showDialog({
        title: t("sessionEdit.warmupPresets.replaceTitle"),
        message: t("sessionEdit.warmupPresets.replaceMessage", { name }),
        icon: icons.flame,
        actions: [
          {
            label: t("sessionEdit.warmupPresets.apply"),
            onPress: () => {
              void runPreset(presetId);
            },
          },
          { label: t("common.cancel"), variant: "tertiary" },
        ],
      });
    },
    [warmupCount, runPreset, t],
  );

  const netAdded = useMemo(() => {
    let count = 0;
    for (const [exerciseId, ids] of Object.entries(selected)) {
      const initialCount = initialSelected[exerciseId]?.length ?? 0;
      count += Math.max(0, ids.length - initialCount);
    }
    return count;
  }, [selected, initialSelected]);

  const listHeader = (
    <View style={styles.header}>
      <Stack gap="sm">
        <SectionHeader title={t("warmupLibrary.presets")} />
        <View style={styles.presetGrid}>
          {WARMUP_PRESETS.map((preset) => {
            const duration = formatEstimatedDuration(
              estimateWarmupPresetDurationSec(preset),
            );
            return (
              <Card
                key={preset.id}
                tone="default"
                onPress={() => {
                  if (!applyingPreset) confirmPreset(preset.id);
                }}
                style={styles.presetCard}
              >
                <Text variant="label">
                  {t(`sessionEdit.warmupPresets.${preset.id}`)}
                </Text>
                <Text variant="caption">
                  {t(`sessionEdit.warmupPresets.${preset.id}Hint`)}
                </Text>
                {duration ? (
                  <Text variant="caption">{duration}</Text>
                ) : null}
              </Card>
            );
          })}
        </View>
        <SectionHeader title={t("warmupLibrary.catalog")} />
      </Stack>
    </View>
  );

  return (
    <Screen
      scroll={false}
      padded={false}
      footer={
        <Button
          size="lg"
          label={
            netAdded > 0
              ? t("warmupLibrary.doneAdded", { count: netAdded })
              : t("warmupLibrary.done")
          }
          variant={netAdded > 0 ? "primary" : "secondary"}
          onPress={() => router.back()}
        />
      }
    >
      <FlashList
        data={exercises}
        keyExtractor={(item) => item.id}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.list}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          <EmptyState
            icon={icons.flame}
            title={t("warmupLibrary.catalog")}
            body={t("sessionEdit.warmupEmpty")}
          />
        }
        renderItem={({ item }) => {
          const count = selected[item.id]?.length ?? 0;
          const selectedOnSession = count > 0;
          return (
            <ListRow
              title={exerciseDisplayName(item.name, item.origin)}
              subtitle={formatWarmupSubtitle(item.name)}
              onPress={() => {
                void toggleExercise(item);
              }}
              right={
                selectedOnSession ? (
                  <View style={styles.check}>
                    <Icon name={icons.checkmark} size={16} tone="accent" />
                    {count > 1 ? (
                      <Text variant="caption">{count}</Text>
                    ) : null}
                  </View>
                ) : (
                  <Icon name={icons.plus} size={16} tone="muted" />
                )
              }
            />
          );
        }}
      />
    </Screen>
  );
}

function formatWarmupSubtitle(name: string) {
  return `${warmupPrescriptionFor(name).targetDurationSec}s`;
}

function createStyles(colors: ColorTokens) {
  return {
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  list: {
    paddingBottom: spacing.xl,
  },
  presetGrid: {
    gap: spacing.sm,
  },
  presetCard: {
    gap: spacing.xxs,
  },
  check: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing.xxs,
    minWidth: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.accentSoft,
    justifyContent: "center" as const,
    paddingHorizontal: spacing.xs,
  },
};
}