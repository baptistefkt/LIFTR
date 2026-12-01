import { useCallback, useMemo, useState } from "react";
import { Alert, View } from "react-native";
import { FlashList } from "@shopify/flash-list";
import {
  Stack as RouterStack,
  useFocusEffect,
  useLocalSearchParams,
} from "expo-router";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { TextField } from "@/components/text-field";
import { ListGroup, ListRow } from "@/components/list-row";
import { Stepper } from "@/components/stepper";
import { EmptyState } from "@/components/empty-state";
import { SkeletonRows } from "@/components/skeleton";
import { Icon, icons } from "@/components/icon";
import {
  addWorkoutExercise,
  createCustomExercise,
  deleteWorkoutExercise,
  getSession,
  listExercises,
  listWorkoutExercises,
  updateWorkoutExercise,
  type Exercise,
  type WorkoutExercise,
} from "@/db/repositories";
import { colors } from "@/theme";

type Mode = "list" | "library" | "custom";

export default function SessionEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [sessionName, setSessionName] = useState("Edit session");
  const [items, setItems] = useState<WorkoutExercise[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [mode, setMode] = useState<Mode>("list");
  const [query, setQuery] = useState("");
  const [customName, setCustomName] = useState("");
  const [customMode, setCustomMode] = useState<"reps" | "duration">("reps");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const reload = useCallback(async () => {
    if (!id) return;
    const [session, workoutExercises, library] = await Promise.all([
      getSession(id),
      listWorkoutExercises(id),
      listExercises(),
    ]);
    if (session) setSessionName(session.name);
    setItems(workoutExercises);
    setExercises(library);
    setReady(true);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  function save(item: WorkoutExercise, patch: Parameters<typeof updateWorkoutExercise>[1]) {
    setItems((current) =>
      current.map((row) => {
        if (row.id !== item.id) return row;
        return {
          ...row,
          sets: patch.sets ?? row.sets,
          target_reps:
            patch.targetReps === undefined ? row.target_reps : patch.targetReps,
          target_duration_sec:
            patch.targetDurationSec === undefined
              ? row.target_duration_sec
              : patch.targetDurationSec,
          load_kg: patch.loadKg === undefined ? row.load_kg : patch.loadKg,
          rest_sec: patch.restSec ?? row.rest_sec,
        };
      }),
    );
    void updateWorkoutExercise(item.id, patch);
  }

  const addExercise = useCallback(
    async (exercise: Exercise) => {
      if (!id) return;
      const workoutExerciseId = await addWorkoutExercise({
        sessionId: id,
        exerciseId: exercise.id,
        trackingMode: exercise.tracking_mode,
        sets: 3,
        targetReps: exercise.tracking_mode === "reps" ? 8 : undefined,
        targetDurationSec: exercise.tracking_mode === "duration" ? 30 : undefined,
        restSec: exercise.tracking_mode === "reps" ? 90 : 45,
      });
      setEditingId(workoutExerciseId);
      setMode("list");
      setQuery("");
      await reload();
    },
    [id, reload],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return exercises;
    return exercises.filter((exercise) => {
      const haystack = [
        exercise.name,
        exercise.equipment,
        exercise.muscle_groups,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [exercises, query]);

  const renderLibraryItem = useCallback(
    ({ item, index }: { item: Exercise; index: number }) => (
      <ListRow
        title={item.name}
        subtitle={`${item.tracking_mode === "reps" ? "Reps" : "Duration"} · ${item.equipment ?? "Custom"}`}
        leading={
          <Icon name={icons.dumbbell} size={18} color={colors.primary} />
        }
        onPress={() => {
          void addExercise(item);
        }}
        last={index === filtered.length - 1}
      />
    ),
    [addExercise, filtered.length],
  );

  return (
    <>
      <RouterStack.Screen options={{ title: sessionName }} />
      <Screen scroll={mode !== "library"}>
      {mode === "library" ? (
        <View style={styles.flex}>
          <Stack gap="md" style={styles.flex}>
            <TextField
              label="Search exercises"
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
              autoCapitalize="none"
              placeholder="Bench, dumbbell, hamstrings"
            />
            <Text variant="caption">
              {filtered.length} exercise{filtered.length === 1 ? "" : "s"}
            </Text>
            {filtered.length === 0 ? (
              <EmptyState
                icon={icons.search}
                title="No matches"
                body="Try another name, muscle group, or piece of equipment."
              />
            ) : (
              <FlashList
                data={filtered}
                keyExtractor={(item) => item.id}
                renderItem={renderLibraryItem}
                keyboardShouldPersistTaps="handled"
                style={styles.flex}
              />
            )}
            <Button label="Back" variant="secondary" onPress={() => setMode("list")} />
          </Stack>
        </View>
      ) : null}

      {mode === "custom" ? (
        <Stack gap="md">
          <TextField
            label="Exercise name"
            value={customName}
            onChangeText={setCustomName}
            autoFocus
            autoCorrect={false}
            placeholder="Cable fly"
          />
          <Stack horizontal gap="xs">
            <Button
              style={styles.flex}
              size="compact"
              label="Reps"
              variant={customMode === "reps" ? "primary" : "secondary"}
              onPress={() => setCustomMode("reps")}
            />
            <Button
              style={styles.flex}
              size="compact"
              label="Duration"
              variant={customMode === "duration" ? "primary" : "secondary"}
              onPress={() => setCustomMode("duration")}
            />
          </Stack>
          <Button
            label="Create and add"
            disabled={!customName.trim() || !id}
            onPress={async () => {
              if (!id || !customName.trim()) return;
              const exerciseId = await createCustomExercise(
                customName.trim(),
                customMode,
              );
              const workoutExerciseId = await addWorkoutExercise({
                sessionId: id,
                exerciseId,
                trackingMode: customMode,
                sets: 3,
                targetReps: customMode === "reps" ? 8 : undefined,
                targetDurationSec: customMode === "duration" ? 30 : undefined,
                restSec: customMode === "reps" ? 90 : 45,
              });
              setCustomName("");
              setEditingId(workoutExerciseId);
              setMode("list");
              await reload();
            }}
          />
          <Button label="Cancel" variant="ghost" onPress={() => setMode("list")} />
        </Stack>
      ) : null}

      {mode === "list" ? (
        <Stack gap="md">
          <Text variant="title">Exercises</Text>
          <Button label="Add from library" onPress={() => setMode("library")} />
          <Button
            label="Create custom exercise"
            variant="secondary"
            onPress={() => setMode("custom")}
          />
          {!ready ? (
            <SkeletonRows count={3} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={icons.dumbbell}
              title="No exercises yet"
              body="Add one from the library, then set the load, reps, and rest."
              actionLabel="Add from library"
              onAction={() => setMode("library")}
            />
          ) : (
            items.map((item) => (
              <Stack key={item.id} gap="sm">
                <ListGroup>
                  <ListRow
                    title={item.exercise_name ?? "Exercise"}
                    subtitle={prescription(item)}
                    leading={
                      <Icon
                        name={icons.dumbbell}
                        size={18}
                        color={colors.primary}
                      />
                    }
                    right={editingId === item.id ? "Close" : undefined}
                    onPress={() =>
                      setEditingId((current) =>
                        current === item.id ? null : item.id,
                      )
                    }
                    last
                  />
                </ListGroup>
                {editingId === item.id ? (
                  <Stack gap="xs">
                    <Stepper
                      label="Sets"
                      value={item.sets}
                      min={1}
                      onChange={(sets) => save(item, { sets })}
                    />
                    {item.tracking_mode === "reps" ? (
                      <Stepper
                        label="Reps"
                        value={item.target_reps ?? 8}
                        min={1}
                        onChange={(targetReps) => save(item, { targetReps })}
                      />
                    ) : (
                      <Stepper
                        label="Seconds"
                        value={item.target_duration_sec ?? 30}
                        min={5}
                        step={5}
                        onChange={(targetDurationSec) =>
                          save(item, { targetDurationSec })
                        }
                      />
                    )}
                    <Stepper
                      label="Load (kg)"
                      value={item.load_kg ?? 0}
                      min={0}
                      step={2.5}
                      format={(value) => (value === 0 ? "None" : String(value))}
                      onChange={(loadKg) => save(item, { loadKg })}
                    />
                    <Stepper
                      label="Rest (sec)"
                      value={item.rest_sec}
                      min={0}
                      step={15}
                      onChange={(restSec) => save(item, { restSec })}
                    />
                    <Button
                      label="Remove exercise"
                      variant="danger"
                      onPress={() => {
                        Alert.alert(
                          `Remove ${item.exercise_name ?? "this exercise"}?`,
                          "It leaves this session. Past logs stay in history.",
                          [
                            { text: "Cancel", style: "cancel" },
                            {
                              text: "Remove",
                              style: "destructive",
                              onPress: () => {
                                void deleteWorkoutExercise(item.id).then(reload);
                                setEditingId(null);
                              },
                            },
                          ],
                        );
                      }}
                    />
                  </Stack>
                ) : null}
              </Stack>
            ))
          )}
        </Stack>
      ) : null}
      </Screen>
    </>
  );
}

function prescription(item: WorkoutExercise) {
  const load = item.load_kg ? ` · ${item.load_kg} kg` : "";
  if (item.tracking_mode === "reps") {
    return `${item.sets} × ${item.target_reps ?? "?"} reps${load} · rest ${item.rest_sec}s`;
  }
  return `${item.sets} × ${item.target_duration_sec ?? "?"}s${load} · rest ${item.rest_sec}s`;
}

const styles = {
  flex: { flex: 1 },
} as const;
