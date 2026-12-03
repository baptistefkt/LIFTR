import { useCallback, useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import * as Haptics from "@/lib/haptics";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { Chip } from "@/components/chip";
import { TextField } from "@/components/text-field";
import { ListRow } from "@/components/list-row";
import { PressableScale } from "@/components/pressable-scale";
import { SegmentedControl } from "@/components/segmented-control";
import { Sheet } from "@/components/sheet";
import { EmptyState } from "@/components/empty-state";
import { Icon, icons } from "@/components/icon";
import { defaultPrescription } from "@/lib/exercise-defaults";
import { compareExerciseMatches } from "@/lib/exercise-rank";
import {
  addWorkoutExercise,
  createCustomExercise,
  listExercises,
  type Exercise,
} from "@/db/repositories";
import { colors, radius, spacing, typography } from "@/theme";

type Mode = "reps" | "duration";

const MODES = [
  { value: "reps", label: "Reps" },
  { value: "duration", label: "Duration" },
] as const;

/** Quick filters mapped to library `equipment` values. */
const EQUIPMENT_FILTERS = [
  { value: "dumbbell", label: "Dumbbell" },
  { value: "barbell", label: "Barbell" },
  { value: "bodyweight", label: "Bodyweight" },
  { value: "cable", label: "Cable" },
  { value: "kettlebell", label: "Kettlebell" },
  { value: "machine", label: "Machine" },
] as const;

type EquipmentFilter = (typeof EQUIPMENT_FILTERS)[number]["value"];

export default function ExerciseLibraryScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [query, setQuery] = useState("");
  const [equipment, setEquipment] = useState<EquipmentFilter | null>(null);
  const [added, setAdded] = useState<Record<string, number>>({});
  const [creating, setCreating] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void listExercises().then((rows) => {
        if (alive) setExercises(rows);
      });
      return () => {
        alive = false;
      };
    }, []),
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const queryTokens = needle
      ? needle.split(/[^a-z0-9]+/).filter(Boolean)
      : [];

    const matched = exercises.filter((exercise) => {
      if (equipment && exercise.equipment !== equipment) return false;
      if (queryTokens.length === 0) return true;
      const haystack = [
        exercise.name,
        exercise.equipment,
        exercise.muscle_groups,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return queryTokens.every((token) => haystack.includes(token));
    });

    if (queryTokens.length === 0) return matched;
    return [...matched].sort((a, b) => compareExerciseMatches(a, b, needle));
  }, [exercises, query, equipment]);

  const addExercise = useCallback(
    async (exercise: Pick<Exercise, "id" | "tracking_mode">) => {
      if (!sessionId) return;
      const defaults = defaultPrescription(exercise.tracking_mode);
      await addWorkoutExercise({
        sessionId,
        exerciseId: exercise.id,
        trackingMode: exercise.tracking_mode,
        ...defaults,
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setAdded((current) => ({
        ...current,
        [exercise.id]: (current[exercise.id] ?? 0) + 1,
      }));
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
            ? `Create “${query.trim()}”`
            : "Create custom exercise"}
        </Text>
        <Text variant="caption">Not in the library? Add your own.</Text>
      </View>
    </PressableScale>
  );

  const totalAdded = Object.values(added).reduce((sum, n) => sum + n, 0);

  return (
    <>
      <Screen
        scroll={false}
        padded={false}
        footer={
          <Button
            size="lg"
            label={totalAdded > 0 ? `Done · ${totalAdded} added` : "Done"}
            variant={totalAdded > 0 ? "primary" : "secondary"}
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
                label="Search"
                value={query}
                onChangeText={setQuery}
                placeholder="Name, muscle or equipment"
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
                {EQUIPMENT_FILTERS.map((filter) => (
                  <Chip
                    key={filter.value}
                    label={filter.label}
                    selected={equipment === filter.value}
                    onPress={() =>
                      setEquipment((current) =>
                        current === filter.value ? null : filter.value,
                      )
                    }
                  />
                ))}
              </ScrollView>
              {query.trim() ? createRow : null}
              <Text variant="caption" style={styles.count}>
                {filtered.length} exercise{filtered.length === 1 ? "" : "s"}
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
              title="No matches"
              body="Try another name, muscle group, or piece of equipment."
            />
          }
          renderItem={({ item, index }) => {
            const count = added[item.id] ?? 0;
            return (
              <ListRow
                title={item.name}
                subtitle={exerciseSubtitle(item)}
                right={
                  <AddBadge count={count} />
                }
                showChevron={false}
                onPress={() => {
                  void addExercise(item);
                }}
                accessibilityLabel={`Add ${item.name}`}
                last={index === filtered.length - 1}
              />
            );
          }}
        />
      </Screen>

      <CreateExerciseSheet
        visible={creating}
        initialName={query.trim()}
        onCancel={() => setCreating(false)}
        onCreate={async (name, mode) => {
          const exerciseId = await createCustomExercise(name, mode);
          await addExercise({ id: exerciseId, tracking_mode: mode });
          setCreating(false);
          setExercises(await listExercises());
        }}
      />
    </>
  );
}

function exerciseSubtitle(item: Exercise) {
  const parts: string[] = [];
  if (item.origin === "custom") parts.push("Custom");
  else if (item.equipment) parts.push(capitalize(item.equipment));
  if (item.tracking_mode === "duration") parts.push("Timed");
  if (item.muscle_groups) {
    try {
      const groups = JSON.parse(item.muscle_groups) as unknown;
      if (Array.isArray(groups) && groups.length > 0) {
        parts.push(groups.slice(0, 2).map(String).join(", "));
      }
    } catch {
      // Malformed muscle list — skip it.
    }
  }
  return parts.join(" · ");
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function AddBadge({ count }: { count: number }) {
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
  onCancel,
  onCreate,
}: {
  visible: boolean;
  initialName: string;
  onCancel: () => void;
  onCreate: (name: string, mode: Mode) => Promise<void>;
}) {
  return (
    <Sheet visible={visible} onDismiss={onCancel} size="full">
      <CreateExerciseBody
        initialName={initialName}
        onCancel={onCancel}
        onCreate={onCreate}
      />
    </Sheet>
  );
}

function CreateExerciseBody({
  initialName,
  onCancel,
  onCreate,
}: {
  initialName: string;
  onCancel: () => void;
  onCreate: (name: string, mode: Mode) => Promise<void>;
}) {
  const [name, setName] = useState(initialName);
  const [mode, setMode] = useState<Mode>("reps");
  const [saving, setSaving] = useState(false);

  return (
    <Stack gap="md">
      <Text variant="title">Custom exercise</Text>
      <TextField
        label="Exercise name"
        value={name}
        onChangeText={setName}
        autoFocus
        autoCorrect={false}
        placeholder="Cable fly"
      />
      <Stack gap="xs">
        <Text variant="label">Tracked by</Text>
        <SegmentedControl options={MODES} value={mode} onChange={setMode} />
      </Stack>
      <Button
        size="lg"
        label="Create and add"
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
      <Button label="Cancel" variant="tertiary" onPress={onCancel} />
    </Stack>
  );
}

const styles = StyleSheet.create({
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
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderCurve: "continuous",
    backgroundColor: colors.accentSoft,
  },
  createIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  badgeDone: {
    backgroundColor: colors.accent,
  },
  badgeText: {
    color: colors.accentText,
    fontSize: 12,
    fontFamily: typography.family.bold,
  },
});
