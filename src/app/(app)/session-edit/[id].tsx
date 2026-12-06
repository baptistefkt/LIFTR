import { useCallback, useMemo, useState } from "react";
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
import { Pill } from "@/components/pill";
import { icons } from "@/components/icon";
import { Sheet } from "@/components/sheet";
import { Stepper } from "@/components/stepper";
import { SegmentedControl } from "@/components/segmented-control";
import { EmptyState } from "@/components/empty-state";
import { SkeletonRows } from "@/components/skeleton";
import { FadeIn } from "@/components/fade-in";
import { showDialog } from "@/lib/dialog";
import { openSession } from "@/lib/open-session";
import { LOAD_EDIT_STEP_KG, normalizeLoadKg } from "@/domain/load";
import { defaultPrescription } from "@/lib/exercise-defaults";
import { formatWeekdaysShort, parseWeekdays } from "@/lib/weekdays";
import { normalizeScheduleMode, type ScheduleMode } from "@/lib/schedule-mode";
import { MoreMenu } from "@/components/more-menu";
import { SectionHeader } from "@/components/section-header";
import { ExerciseCard } from "@/components/exercise-card";
import { ReorderList } from "@/components/reorder-list";
import { formatEstimatedDuration, formatPrescription } from "@/lib/format";
import { estimateSessionDurationSec } from "@/lib/session-duration";
import { SessionSheet } from "@/components/session-sheet";
import {
  deleteSessionTemplate,
  deleteWorkoutExercise,
  getProgram,
  getSession,
  listWorkoutExercises,
  reorderWorkoutExercises,
  updateSession,
  updateWorkoutExercise,
  type WorkoutExercise,
} from "@/db/repositories";
import { spacing } from "@/theme";
import { exerciseDisplayName } from "@/i18n/display";
import { useT } from "@/providers/i18n-provider";

export default function SessionEditScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [sessionName, setSessionName] = useState("");
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [programId, setProgramId] = useState<string | null>(null);
  const [programActive, setProgramActive] = useState(false);
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>("rotation");
  const [items, setItems] = useState<WorkoutExercise[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingSession, setEditingSession] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [draft, setDraft] = useState<WorkoutExercise[]>([]);
  const [dragging, setDragging] = useState(false);
  const [ready, setReady] = useState(false);

  const trackingModes = useMemo(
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

  const reload = useCallback(async () => {
    if (!id) return;
    const [session, workoutExercises] = await Promise.all([
      getSession(id),
      listWorkoutExercises(id),
    ]);
    if (session) {
      const program = await getProgram(session.program_id);
      setProgramId(session.program_id);
      setProgramActive(program?.status === "active");
      setScheduleMode(normalizeScheduleMode(program?.schedule_mode));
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
    const nextMode = patch.trackingMode ?? item.tracking_mode;
    const switching = nextMode !== item.tracking_mode;
    const defaults = switching ? defaultPrescription(nextMode) : null;

    const next: Parameters<typeof updateWorkoutExercise>[1] = { ...patch };
    if (switching && defaults) {
      if (nextMode === "reps") {
        next.targetReps = item.target_reps ?? defaults.targetReps ?? 8;
      } else {
        next.targetDurationSec =
          item.target_duration_sec ?? defaults.targetDurationSec ?? 30;
      }
      next.restSec = patch.restSec ?? defaults.restSec;
    }

    setItems((current) =>
      current.map((row) => {
        if (row.id !== item.id) return row;
        return {
          ...row,
          tracking_mode: nextMode,
          sets: next.sets ?? row.sets,
          target_reps:
            next.targetReps === undefined ? row.target_reps : next.targetReps,
          target_duration_sec:
            next.targetDurationSec === undefined
              ? row.target_duration_sec
              : next.targetDurationSec,
          load_kg: next.loadKg === undefined ? row.load_kg : next.loadKg,
          rest_sec: next.restSec ?? row.rest_sec,
        };
      }),
    );
    void updateWorkoutExercise(item.id, next);
  }

  const estimatedDurationLabel = useMemo(
    () => formatEstimatedDuration(estimateSessionDurationSec(items)),
    [items],
  );

  const reorderItems = useMemo(
    () =>
      draft.map((item) => ({
        id: item.id,
        title: displayExerciseName(item.exercise_name, t),
        subtitle: formatPrescription(item),
      })),
    [draft, t],
  );

  function startReordering() {
    setDraft(items);
    setReordering(true);
  }

  function cancelReordering() {
    setReordering(false);
    setDragging(false);
  }

  async function saveOrder() {
    if (!id) return;
    const changed = draft.some((item, index) => item.id !== items[index]?.id);
    setItems(draft);
    setReordering(false);
    if (changed) {
      await reorderWorkoutExercises(
        id,
        draft.map((item) => item.id),
      );
    }
  }

  function applyDrop(orderedIds: string[]) {
    setDraft((current) => {
      const byId = new Map(current.map((item) => [item.id, item]));
      const next = orderedIds
        .map((itemId) => byId.get(itemId))
        .filter((item): item is WorkoutExercise => item != null);
      return next.length === current.length ? next : current;
    });
  }

  const openLibrary = () =>
    router.push({
      pathname: "/(app)/exercise-library",
      params: { sessionId: id },
    });

  const editing = items.find((item) => item.id === editingId) ?? null;
  const weekdaysLabel = formatWeekdaysShort(weekdays);
  const schedulePill =
    scheduleMode === "weekly"
      ? {
          label: weekdaysLabel ?? t("sessionEdit.needsSchedule"),
          tone: (weekdaysLabel ? "accent" : "warning") as
            | "accent"
            | "warning",
        }
      : null;
  const canStart = ready && !reordering && programActive && items.length > 0 && programId != null;

  const confirmDeleteSession = () => {
    showDialog({
      title: t("sessionEdit.deleteTitle", {
        name: sessionName || t("common.thisSession"),
      }),
      message: t("sessionEdit.deleteMessage"),
      icon: icons.trash,
      iconTone: "danger",
      actions: [
        {
          label: t("sessionEdit.delete"),
          variant: "destructive",
          onPress: () => {
            if (!id) return;
            void deleteSessionTemplate(id).then(() => {
              router.back();
            });
          },
        },
        { label: t("common.cancel"), variant: "tertiary" },
      ],
    });
  };

  return (
    <>
      <RouterStack.Screen options={{ title: "" }} />
      <Screen
        scrollEnabled={!dragging}
        footer={
          // Training is the goal of a filled-in session, so it leads; adding
          // exercises steps back to secondary. An empty session can only add.
          reordering ? (
            <>
              <Button
                size="lg"
                label={t("sessionEdit.saveOrder")}
                onPress={() => void saveOrder()}
              />
              <Button
                label={t("common.cancel")}
                variant="tertiary"
                onPress={cancelReordering}
              />
            </>
          ) : canStart ? (
            <>
              <Button
                size="lg"
                label={t("sessionEdit.start")}
                icon={icons.play}
                onPress={() => {
                  if (id && programId) void openSession(id, programId);
                }}
              />
              <Button
                label={t("sessionEdit.addExercise")}
                variant="secondary"
                icon={icons.plus}
                onPress={openLibrary}
              />
            </>
          ) : (
            <Button
              size="lg"
              label={t("sessionEdit.addExercise")}
              icon={icons.plus}
              onPress={openLibrary}
            />
          )
        }
      >
        <ScreenHeader
          title={sessionName || t("common.session")}
          subtitle={
            ready ? (
              <View style={styles.meta}>
                <Pill
                  label={
                    items.length === 0
                      ? t("sessionEdit.noExercises")
                      : t("sessionEdit.exerciseCount", { count: items.length })
                  }
                />
                {estimatedDurationLabel ? (
                  <Pill label={estimatedDurationLabel} />
                ) : null}
                {schedulePill ? (
                  <Pill label={schedulePill.label} tone={schedulePill.tone} />
                ) : null}
              </View>
            ) : undefined
          }
          right={
            <MoreMenu
              label={t("sessionEdit.options")}
              actions={[
                {
                  id: "edit",
                  title: t("sessionEdit.edit"),
                  icon: icons.pencil,
                  onPress: () => setEditingSession(true),
                },
                {
                  id: "delete",
                  title: t("sessionEdit.delete"),
                  icon: icons.trash,
                  destructive: true,
                  onPress: confirmDeleteSession,
                },
              ]}
            />
          }
        />
        {!ready ? (
          <SkeletonRows count={3} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={icons.dumbbell}
            title={t("sessionEdit.emptyTitle")}
            body={t("sessionEdit.emptyBody")}
          />
        ) : (
          <FadeIn>
            <Stack gap="sm">
              <SectionHeader
                title={t("sessionEdit.exercises")}
                actionLabel={
                  items.length > 1 && !reordering
                    ? t("common.reorder")
                    : undefined
                }
                actionIcon={icons.reorder}
                onAction={startReordering}
              />
              {reordering ? (
                <>
                  <Text variant="caption">{t("sessionEdit.reorderHint")}</Text>
                  <ReorderList
                    items={reorderItems}
                    onReorder={applyDrop}
                    onDragActiveChange={setDragging}
                  />
                </>
              ) : (
                items.map((item, index) => (
                  <ExerciseCard
                    key={item.id}
                    index={index}
                    item={item}
                    onPress={() => setEditingId(item.id)}
                  />
                ))
              )}
            </Stack>
          </FadeIn>
        )}
      </Screen>

      <SessionSheet
        visible={editingSession}
        title={t("sessionEdit.edit")}
        submitLabel={t("common.save")}
        scheduleMode={scheduleMode}
        initialName={sessionName}
        initialWeekdays={weekdays}
        onCancel={() => setEditingSession(false)}
        onSubmit={async ({ name, weekdays: nextWeekdays }) => {
          if (!id) return;
          await updateSession(id, { name, weekdays: nextWeekdays });
          setEditingSession(false);
          await reload();
        }}
      />

      <Sheet
        visible={editing != null}
        onDismiss={() => setEditingId(null)}
        size="fit"
      >
        {editing ? (
          <>
            <Stack gap="xxs">
              <Text variant="eyebrow">{t("sessionEdit.editExercise")}</Text>
              <Text variant="title" numberOfLines={2}>
                {displayExerciseName(editing.exercise_name, t)}
              </Text>
            </Stack>
            <Stack gap="xs">
              <Text variant="label">{t("sessionEdit.trackedBy")}</Text>
              <SegmentedControl
                options={[...trackingModes]}
                value={editing.tracking_mode}
                onChange={(trackingMode) => save(editing, { trackingMode })}
              />
            </Stack>
            <View style={styles.grid}>
              <Stepper
                label={t("sessionEdit.sets")}
                value={editing.sets}
                min={1}
                onChange={(sets) => save(editing, { sets })}
              />
              {editing.tracking_mode === "reps" ? (
                <Stepper
                  label={t("sessionEdit.trackingReps")}
                  value={editing.target_reps ?? 8}
                  min={1}
                  onChange={(targetReps) => save(editing, { targetReps })}
                />
              ) : (
                <Stepper
                  label={t("sessionEdit.seconds")}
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
                label={t("sessionEdit.loadKg")}
                value={editing.load_kg ?? 0}
                min={0}
                step={LOAD_EDIT_STEP_KG}
                format={(value) =>
                  value === 0 ? t("common.none") : String(value)
                }
                onChange={(loadKg) =>
                  save(editing, { loadKg: normalizeLoadKg(loadKg) })
                }
              />
              <Stepper
                label={t("sessionEdit.restSec")}
                value={editing.rest_sec}
                min={0}
                step={15}
                onChange={(restSec) => save(editing, { restSec })}
              />
            </View>
            <Button
              label={t("common.done")}
              variant="secondary"
              onPress={() => setEditingId(null)}
            />
            <Button
              label={t("sessionEdit.removeFromSession")}
              variant="destructive"
              size="sm"
              onPress={() => {
                const target = editing;
                setEditingId(null);
                showDialog({
                  title: t("sessionEdit.removeTitle", {
                    name: displayExerciseName(
                      target.exercise_name,
                      t,
                      "thisExercise",
                    ),
                  }),
                  message: t("sessionEdit.removeMessage"),
                  icon: icons.trash,
                  iconTone: "danger",
                  actions: [
                    {
                      label: t("common.remove"),
                      variant: "destructive",
                      onPress: () => {
                        void deleteWorkoutExercise(target.id).then(reload);
                      },
                    },
                    { label: t("common.cancel"), variant: "tertiary" },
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

function displayExerciseName(
  name: string | null | undefined,
  t: (scope: string) => string,
  fallbackKey: "exercise" | "thisExercise" = "exercise",
) {
  if (!name) return t(`common.${fallbackKey}`);
  return exerciseDisplayName(name, "library");
}

const styles = StyleSheet.create({
  meta: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
    marginTop: spacing.xxs,
  },
  grid: {
    flexDirection: "row",
    gap: spacing.sm,
  },
});
