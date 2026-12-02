import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  Stack as RouterStack,
  router,
  useFocusEffect,
  useLocalSearchParams,
} from "expo-router";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { IconWell } from "@/components/icon-well";
import { Icon, icons } from "@/components/icon";
import { Sheet } from "@/components/sheet";
import { Stepper } from "@/components/stepper";
import { EmptyState } from "@/components/empty-state";
import { SkeletonRows } from "@/components/skeleton";
import { FadeIn } from "@/components/fade-in";
import { showDialog } from "@/lib/dialog";
import { formatPrescription, formatRest } from "@/lib/format";
import { parseWeekdays } from "@/lib/weekdays";
import { MoreMenu } from "@/components/more-menu";
import { WeekdayPicker } from "@/components/weekday-picker";
import { SectionHeader } from "@/components/section-header";
import {
  deleteSessionTemplate,
  deleteWorkoutExercise,
  getSession,
  listWorkoutExercises,
  updateSessionWeekdays,
  updateWorkoutExercise,
  type WorkoutExercise,
} from "@/db/repositories";
import { spacing } from "@/theme";

export default function SessionEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [sessionName, setSessionName] = useState("");
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [items, setItems] = useState<WorkoutExercise[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const reload = useCallback(async () => {
    if (!id) return;
    const [session, workoutExercises] = await Promise.all([
      getSession(id),
      listWorkoutExercises(id),
    ]);
    if (session) {
      setSessionName(session.name);
      setWeekdays(parseWeekdays(session.schedule_weekdays));
    }
    setItems(workoutExercises);
    setReady(true);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  function save(
    item: WorkoutExercise,
    patch: Parameters<typeof updateWorkoutExercise>[1],
  ) {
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

  const openLibrary = () =>
    router.push({
      pathname: "/(app)/exercise-library",
      params: { sessionId: id },
    });

  const editing = items.find((item) => item.id === editingId) ?? null;

  const confirmDeleteSession = () => {
    showDialog({
      title: `Delete ${sessionName || "this session"}?`,
      message:
        "This session and its exercises are removed. Past logs stay in history.",
      icon: icons.trash,
      iconTone: "danger",
      actions: [
        {
          label: "Delete session",
          variant: "destructive",
          onPress: () => {
            if (!id) return;
            void deleteSessionTemplate(id).then(() => {
              router.back();
            });
          },
        },
        { label: "Cancel", variant: "tertiary" },
      ],
    });
  };

  return (
    <>
      <RouterStack.Screen options={{ title: "" }} />
      <Screen
        footer={
          <Button
            size="lg"
            label="Add exercise"
            icon={icons.plus}
            onPress={openLibrary}
          />
        }
      >
        <ScreenHeader
          title={sessionName || "Session"}
          subtitle={
            ready
              ? `${items.length} exercise${items.length === 1 ? "" : "s"}`
              : undefined
          }
          right={
            <MoreMenu
              label="Session options"
              actions={[
                {
                  id: "delete",
                  title: "Delete session",
                  destructive: true,
                  onPress: confirmDeleteSession,
                },
              ]}
            />
          }
        />
        {!ready ? (
          <SkeletonRows count={3} />
        ) : (
          <FadeIn>
            <Stack gap="md">
              <Stack gap="sm">
                <SectionHeader title="Schedule" />
                <Text variant="bodySecondary">
                  Pick weekdays for Home “today”. Leave empty to use rotation
                  order only.
                </Text>
                <WeekdayPicker
                  value={weekdays}
                  onChange={(next) => {
                    setWeekdays(next);
                    if (id) void updateSessionWeekdays(id, next);
                  }}
                />
              </Stack>

              {items.length === 0 ? (
                <EmptyState
                  icon={icons.dumbbell}
                  title="No exercises yet"
                  body="Pick exercises from the library, then set the load, reps and rest."
                />
              ) : (
                <Stack gap="sm">
                  {items.map((item, index) => (
                    <Card
                      key={item.id}
                      onPress={() => setEditingId(item.id)}
                      accessibilityLabel={`Edit ${item.exercise_name ?? "exercise"}`}
                    >
                      <View style={styles.cardRow}>
                        <IconWell icon={icons.dumbbell} size={40} />
                        <View style={styles.flex}>
                          <Text variant="caption">Exercise {index + 1}</Text>
                          <Text style={styles.name} numberOfLines={1}>
                            {item.exercise_name ?? "Exercise"}
                          </Text>
                          <Text variant="bodySecondary" numberOfLines={1}>
                            {formatPrescription(item)} ·{" "}
                            {formatRest(item.rest_sec)}
                          </Text>
                        </View>
                        <Icon name={icons.chevronRight} size={14} tone="muted" />
                      </View>
                    </Card>
                  ))}
                </Stack>
              )}
            </Stack>
          </FadeIn>
        )}
      </Screen>

      <Sheet
        visible={editing != null}
        onDismiss={() => setEditingId(null)}
        size="fit"
      >
        {editing ? (
          <>
            <Stack gap="xxs">
              <Text variant="eyebrow">Edit exercise</Text>
              <Text variant="title" numberOfLines={2}>
                {editing.exercise_name ?? "Exercise"}
              </Text>
            </Stack>
            <View style={styles.grid}>
              <Stepper
                label="Sets"
                value={editing.sets}
                min={1}
                onChange={(sets) => save(editing, { sets })}
              />
              {editing.tracking_mode === "reps" ? (
                <Stepper
                  label="Reps"
                  value={editing.target_reps ?? 8}
                  min={1}
                  onChange={(targetReps) => save(editing, { targetReps })}
                />
              ) : (
                <Stepper
                  label="Seconds"
                  value={editing.target_duration_sec ?? 30}
                  min={5}
                  step={5}
                  onChange={(targetDurationSec) =>
                    save(editing, { targetDurationSec })
                  }
                />
              )}
            </View>
            <View style={styles.grid}>
              <Stepper
                label="Load (kg)"
                value={editing.load_kg ?? 0}
                min={0}
                step={2.5}
                format={(value) => (value === 0 ? "None" : String(value))}
                onChange={(loadKg) => save(editing, { loadKg })}
              />
              <Stepper
                label="Rest (sec)"
                value={editing.rest_sec}
                min={0}
                step={15}
                onChange={(restSec) => save(editing, { restSec })}
              />
            </View>
            <Button
              label="Done"
              variant="secondary"
              onPress={() => setEditingId(null)}
            />
            <Button
              label="Remove from session"
              variant="destructive"
              size="sm"
              onPress={() => {
                const target = editing;
                setEditingId(null);
                showDialog({
                  title: `Remove ${target.exercise_name ?? "this exercise"}?`,
                  message: "It leaves this session. Past logs stay in history.",
                  icon: icons.trash,
                  iconTone: "danger",
                  actions: [
                    {
                      label: "Remove",
                      variant: "destructive",
                      onPress: () => {
                        void deleteWorkoutExercise(target.id).then(reload);
                      },
                    },
                    { label: "Cancel", variant: "tertiary" },
                  ],
                });
              }}
            />
          </>
        ) : null}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  cardRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  name: {
    fontSize: 17,
  },
  grid: {
    flexDirection: "row",
    gap: spacing.sm,
  },
});
