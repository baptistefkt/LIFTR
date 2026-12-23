import { useCallback, useMemo, useRef, useState } from "react";
import type { ColorTokens } from "@/providers/theme-provider";
import { ScrollView, View } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import * as Haptics from "@/lib/haptics";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { Chip } from "@/components/chip";
import { TextField } from "@/components/text-field";
import { ExerciseDetailSheet } from "@/components/exercise-detail-sheet";
import { ExerciseThumb } from "@/components/exercise-thumb";
import { ListRow } from "@/components/list-row";
import { PressableScale } from "@/components/pressable-scale";
import { SegmentedControl } from "@/components/segmented-control";
import { Sheet } from "@/components/sheet";
import { EmptyState } from "@/components/empty-state";
import { Icon, icons } from "@/components/icon";
import { getCachedAthleteProfile } from "@/domain/athlete-profile-store";
import {
  LIBRARY_EQUIPMENT_FILTERS,
  type LibraryEquipmentFilter,
} from "@/domain/equipment";
import { defaultPrescription } from "@/lib/exercise-defaults";
import { exerciseTags, libraryRequiredEquipment } from "@/data/library";
import {
  EXERCISE_TAGS,
  matchesExerciseTag,
  type ExerciseTag,
} from "@/data/exercise-tags";
import {
  compareExercisesForBrowse,
  compareExercisesForSearch,
  exerciseEquipmentNeeds,
  matchesEquipmentFilter,
} from "@/lib/exercise-rank";
import {
  addWorkoutExercise,
  createCustomExercise,
  deleteWorkoutExercise,
  listExercises,
  listWorkoutExercises,
  type Exercise,
} from "@/db/repositories";
import { useThemedStyles, radius, spacing, typography } from "@/theme";
import {
  equipmentDisplayName,
  exerciseDisplayName,
  muscleDisplayName,
  tagDisplayName,
} from "@/i18n/display";
import { useT } from "@/providers/i18n-provider";

type Mode = "reps" | "duration";

/** Workout-exercise ids currently on the session, keyed by exercise id. */
type SelectedMap = Record<string, string[]>;

export default function ExerciseLibraryScreen() {
  const styles = useThemedStyles(createStyles);
  const t = useT();
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [availableEquipment, setAvailableEquipment] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [equipment, setEquipment] = useState<LibraryEquipmentFilter | null>(
    null,
  );
  const [tag, setTag] = useState<ExerciseTag | null>(null);
  const [selected, setSelected] = useState<SelectedMap>({});
  const [initialSelected, setInitialSelected] = useState<SelectedMap>({});
  const [creating, setCreating] = useState(false);
  const [detail, setDetail] = useState<Exercise | null>(null);
  const selectedRef = useRef<SelectedMap>({});
  const busyRef = useRef(new Set<string>());

  const modes = useMemo(
    () =>
      [
        { value: "reps" as const, label: t("sessionEdit.trackingReps") },
        {
          value: "duration" as const,
          label: t("sessionEdit.trackingDuration"),
        },
      ] as const,
    [t],
  );

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void listExercises().then((rows) => {
        if (alive) setExercises(rows);
      });
      void getCachedAthleteProfile().then((profile) => {
        if (alive) {
          setAvailableEquipment(profile?.availableEquipment ?? []);
        }
      });
      if (sessionId) {
        void listWorkoutExercises(sessionId).then((rows) => {
          if (!alive) return;
          const map: SelectedMap = {};
          for (const row of rows) {
            if (row.section === "warmup") continue;
            const list = map[row.exercise_id] ?? [];
            list.push(row.id);
            map[row.exercise_id] = list;
          }
          selectedRef.current = map;
          setSelected(map);
          setInitialSelected(map);
        });
      }
      return () => {
        alive = false;
      };
    }, [sessionId]),
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const queryTokens = needle
      ? needle.split(/[^a-z0-9àâäéèêëïîôùûüç]+/i).filter(Boolean)
      : [];

    const matched = exercises.filter((exercise) => {
      const requiredEquipment = libraryRequiredEquipment(exercise.name);
      if (
        equipment &&
        !matchesEquipmentFilter(
          equipment,
          exercise.equipment,
          requiredEquipment,
        )
      ) {
        return false;
      }
      const tags = exerciseTags(exercise.name, exercise.origin);
      if (!matchesExerciseTag(tags, tag)) return false;
      if (queryTokens.length === 0) return true;
      const displayName = exerciseDisplayName(exercise.name, exercise.origin);
      const muscleLabels = parseMuscleGroups(exercise.muscle_groups).map(
        muscleDisplayName,
      );
      const needed = exerciseEquipmentNeeds(
        exercise.equipment,
        requiredEquipment,
      );
      const equipmentLabels = needed.map(equipmentDisplayName);
      const tagLabels = tags.flatMap((item) => [item, tagDisplayName(item)]);
      const haystack = [
        exercise.name,
        displayName,
        ...needed,
        ...equipmentLabels,
        exercise.muscle_groups,
        ...muscleLabels,
        ...tagLabels,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return queryTokens.every((token) => haystack.includes(token));
    });

    if (queryTokens.length === 0) {
      if (availableEquipment.length === 0) return matched;
      return [...matched].sort((a, b) =>
        compareExercisesForBrowse(
          withRequiredEquipment(a),
          withRequiredEquipment(b),
          availableEquipment,
        ),
      );
    }
    return [...matched].sort((a, b) =>
      compareExercisesForSearch(
        withRequiredEquipment(a),
        withRequiredEquipment(b),
        needle,
        availableEquipment,
      ),
    );
  }, [exercises, query, equipment, tag, availableEquipment]);

  const toggleExercise = useCallback(
    async (exercise: Pick<Exercise, "id" | "tracking_mode">) => {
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
          return;
        }

        const defaults = defaultPrescription(exercise.tracking_mode);
        const workoutExerciseId = await addWorkoutExercise({
          sessionId,
          exerciseId: exercise.id,
          trackingMode: exercise.tracking_mode,
          ...defaults,
          section: "main",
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
      } finally {
        busyRef.current.delete(exercise.id);
      }
    },
    [sessionId],
  );

  const createRow = (
    <PressableScale
      accessibilityRole="button"
      onPress={() => setCreating(true)}
      style={styles.createRow}
    >
      <View style={styles.createIcon}>
        <Icon name={icons.plus} size={16} tone="accent" />
      </View>
      <View style={styles.flex}>
        <Text numberOfLines={1}>
          {query.trim()
            ? t("library.createNamed", { name: query.trim() })
            : t("library.createCustom")}
        </Text>
        <Text variant="caption">{t("library.createHint")}</Text>
      </View>
    </PressableScale>
  );

  const netAdded = useMemo(() => {
    let count = 0;
    for (const [exerciseId, ids] of Object.entries(selected)) {
      const initialCount = initialSelected[exerciseId]?.length ?? 0;
      count += Math.max(0, ids.length - initialCount);
    }
    return count;
  }, [selected, initialSelected]);

  return (
    <>
      <Screen
        scroll={false}
        padded={false}
        footer={
          <Button
            size="lg"
            label={
              netAdded > 0
                ? t("library.doneAdded", { count: netAdded })
                : t("library.done")
            }
            variant={netAdded > 0 ? "primary" : "secondary"}
            onPress={() => router.back()}
          />
        }
      >
        <FlashList
          data={filtered}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View style={styles.header}>
              <TextField
                label={t("library.search")}
                value={query}
                onChangeText={setQuery}
                placeholder={t("library.searchPlaceholder")}
                autoCapitalize="none"
                autoCorrect={false}
                clearButtonMode="while-editing"
                returnKeyType="search"
              />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filters}
              >
                <Chip
                  label={t("library.filterAll")}
                  selected={tag == null}
                  onPress={() => setTag(null)}
                />
                {EXERCISE_TAGS.map((filter) => (
                  <Chip
                    key={filter}
                    label={tagDisplayName(filter)}
                    selected={tag === filter}
                    onPress={() =>
                      setTag((current) => (current === filter ? null : filter))
                    }
                  />
                ))}
              </ScrollView>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filters}
              >
                {LIBRARY_EQUIPMENT_FILTERS.map((filter) => (
                  <Chip
                    key={filter}
                    label={equipmentDisplayName(filter)}
                    selected={equipment === filter}
                    onPress={() =>
                      setEquipment((current) =>
                        current === filter ? null : filter,
                      )
                    }
                  />
                ))}
              </ScrollView>
              {query.trim() ? createRow : null}
              <Text variant="caption" style={styles.count}>
                {t("library.count", { count: filtered.length })}
              </Text>
            </View>
          }
          ListFooterComponent={
            filtered.length > 0 && !query.trim() ? (
              <View style={styles.footerCreate}>{createRow}</View>
            ) : null
          }
          ListEmptyComponent={
            <EmptyState
              icon={icons.search}
              title={t("library.noMatchesTitle")}
              body={t("library.noMatchesBody")}
            />
          }
          renderItem={({ item, index }) => {
            const count = selected[item.id]?.length ?? 0;
            const name = exerciseDisplayName(item.name, item.origin);
            return (
              <ListRow
                title={name}
                subtitle={exerciseSubtitle(item, t)}
                trailing={
                  <ExerciseThumb
                    name={item.name}
                    accessibilityLabel={name}
                  />
                }
                right={
                  <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel={
                      count > 0
                        ? t("library.removeA11y", { name })
                        : t("library.addA11y", { name })
                    }
                    hitSlop={8}
                    onPress={() => {
                      void toggleExercise(item);
                    }}
                  >
                    <AddBadge count={count} />
                  </PressableScale>
                }
                rightOutside
                showChevron={false}
                onPress={() => setDetail(item)}
                accessibilityLabel={t("library.openDetailA11y", { name })}
                last={index === filtered.length - 1}
              />
            );
          }}
        />
      </Screen>

      <ExerciseDetailSheet
        exercise={detail}
        selectedCount={detail ? (selected[detail.id]?.length ?? 0) : 0}
        onDismiss={() => setDetail(null)}
        onToggle={() => {
          if (!detail) return;
          void toggleExercise(detail);
        }}
      />

      <CreateExerciseSheet
        visible={creating}
        initialName={query.trim()}
        modes={modes}
        onCancel={() => setCreating(false)}
        onCreate={async (name, mode) => {
          const exerciseId = await createCustomExercise(name, mode);
          await toggleExercise({ id: exerciseId, tracking_mode: mode });
          setCreating(false);
          setExercises(await listExercises());
        }}
      />
    </>
  );
}

function parseMuscleGroups(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const groups = JSON.parse(raw) as unknown;
    if (Array.isArray(groups) && groups.length > 0) {
      return groups.map(String);
    }
  } catch {
    // Malformed muscle list — skip it.
  }
  return [];
}

function withRequiredEquipment(exercise: Exercise) {
  return {
    ...exercise,
    requiredEquipment: libraryRequiredEquipment(exercise.name),
  };
}

function exerciseSubtitle(
  item: Exercise,
  t: (scope: string, options?: Record<string, unknown>) => string,
) {
  const parts: string[] = [];
  if (item.origin === "custom") parts.push(t("common.custom"));
  else {
    const needed = exerciseEquipmentNeeds(
      item.equipment,
      libraryRequiredEquipment(item.name),
    );
    if (needed.length > 0) {
      parts.push(needed.map(equipmentDisplayName).join(" + "));
    }
  }
  if (item.tracking_mode === "duration") parts.push(t("common.timed"));
  const tags = exerciseTags(item.name, item.origin)
    .slice(0, 2)
    .map(tagDisplayName);
  if (tags.length > 0) parts.push(tags.join(", "));
  const muscles = parseMuscleGroups(item.muscle_groups)
    .slice(0, 2)
    .map(muscleDisplayName);
  if (muscles.length > 0) parts.push(muscles.join(", "));
  return parts.join(" · ");
}

function AddBadge({ count }: { count: number }) {
  const styles = useThemedStyles(createStyles);
  if (count > 0) {
    return (
      <View style={[styles.badge, styles.badgeDone]}>
        <Icon name={icons.checkmark} size={14} tone="onAccent" />
        {count > 1 ? (
          <Text style={styles.badgeText}>{count}</Text>
        ) : null}
      </View>
    );
  }
  return (
    <View style={styles.badge}>
      <Icon name={icons.plus} size={14} tone="strong" />
    </View>
  );
}

function CreateExerciseSheet({
  visible,
  initialName,
  modes,
  onCancel,
  onCreate,
}: {
  visible: boolean;
  initialName: string;
  modes: readonly { value: Mode; label: string }[];
  onCancel: () => void;
  onCreate: (name: string, mode: Mode) => Promise<void>;
}) {
  return (
    <Sheet visible={visible} onDismiss={onCancel} size="full">
      <CreateExerciseBody
        initialName={initialName}
        modes={modes}
        onCancel={onCancel}
        onCreate={onCreate}
      />
    </Sheet>
  );
}

function CreateExerciseBody({
  initialName,
  modes,
  onCancel,
  onCreate,
}: {
  initialName: string;
  modes: readonly { value: Mode; label: string }[];
  onCancel: () => void;
  onCreate: (name: string, mode: Mode) => Promise<void>;
}) {
  const t = useT();
  const [name, setName] = useState(initialName);
  const [mode, setMode] = useState<Mode>("reps");
  const [saving, setSaving] = useState(false);

  return (
    <Stack gap="md">
      <Text variant="title">{t("library.customTitle")}</Text>
      <TextField
        label={t("library.exerciseName")}
        value={name}
        onChangeText={setName}
        autoFocus
        autoCorrect={false}
        placeholder={t("library.placeholder")}
      />
      <Stack gap="xs">
        <Text variant="label">{t("library.trackedBy")}</Text>
        <SegmentedControl options={[...modes]} value={mode} onChange={setMode} />
      </Stack>
      <Button
        size="lg"
        label={t("library.createAndAdd")}
        loading={saving}
        disabled={!name.trim()}
        onPress={async () => {
          if (!name.trim() || saving) return;
          setSaving(true);
          try {
            await onCreate(name.trim(), mode);
          } finally {
            setSaving(false);
          }
        }}
      />
      <Button label={t("common.cancel")} variant="tertiary" onPress={onCancel} />
    </Stack>
  );
}

function createStyles(colors: ColorTokens) {
  return {
  flex: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  list: {
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing.lg,
  },
  header: {
    gap: spacing.sm,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs,
  },
  filters: {
    gap: spacing.xs,
    paddingVertical: 2,
  },
  createRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderCurve: "continuous" as const,
    backgroundColor: colors.accentSoft,
  },
  createIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.accentSoft,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  count: {
    paddingTop: spacing.xs,
  },
  footerCreate: {
    paddingTop: spacing.md,
  },
  badge: {
    minWidth: 32,
    height: 32,
    paddingHorizontal: 8,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceRaised,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 2,
  },
  badgeDone: {
    backgroundColor: colors.accent,
  },
  badgeText: {
    color: colors.accentText,
    fontSize: typography.size.eyebrow,
    fontFamily: typography.family.bold,
  },
};
}