import { useCallback, useMemo, useState } from "react";
import { View } from "react-native";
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
import { Pill } from "@/components/pill";
import { icons } from "@/components/icon";
import { Sheet } from "@/components/sheet";
import { Stepper } from "@/components/stepper";
import { SegmentedControl } from "@/components/segmented-control";
import { EmptyState } from "@/components/empty-state";
import { SkeletonRows } from "@/components/skeleton";
import { FadeIn } from "@/components/fade-in";
import { showDialog } from "@/lib/dialog";
import { showToast } from "@/lib/toast";
import { openSession } from "@/lib/open-session";
import { LOAD_EDIT_STEP_KG, normalizeLoadKg } from "@/domain/load";
import { defaultPrescription } from "@/lib/exercise-defaults";
import {
  DEFAULT_WARMUP_CONFIG,
  type WarmupConfig,
} from "@/domain/warmup/config";
import { formatWeekdaysShort, parseWeekdays } from "@/lib/weekdays";
import { normalizeScheduleMode, type ScheduleMode } from "@/lib/schedule-mode";
import { MoreMenu } from "@/components/more-menu";
import { SectionHeader } from "@/components/section-header";
import { ExerciseCard } from "@/components/exercise-card";
import { ReorderList } from "@/components/reorder-list";
import { formatEstimatedDuration, formatPrescription } from "@/lib/format";
import { estimateConfiguredSessionDurationSec } from "@/lib/session-duration";
import { SessionSheet } from "@/components/session-sheet";
import { WarmupSheet } from "@/components/warmup-sheet";
import {
  deleteSessionTemplate,
  deleteWorkoutExercise,
  getProgram,
  getSession,
  listWorkoutExercises,
  reorderWorkoutExercises,
  sessionWarmupConfig,
  updateSession,
  updateSessionWarmup,
  updateWorkoutExercise,
  type WorkoutExercise,
  type WorkoutSection,
} from "@/db/repositories";
import { useThemedStyles, spacing } from "@/theme";
import { exerciseDisplayName } from "@/i18n/display";
import { useT } from "@/providers/i18n-provider";

export default function SessionEditScreen() {
  const styles = useThemedStyles(createStyles);
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [sessionName, setSessionName] = useState("");
  const [warmup, setWarmup] = useState<WarmupConfig>(DEFAULT_WARMUP_CONFIG);
  const [editingWarmupConfig, setEditingWarmupConfig] = useState(false);
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [programId, setProgramId] = useState<string | null>(null);
  const [programActive, setProgramActive] = useState(false);
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>("rotation");
  const [items, setItems] = useState<WorkoutExercise[]>([]);
  const [exerciseDraft, setExerciseDraft] = useState<WorkoutExercise | null>(
    null,
  );
  const [exerciseBaseline, setExerciseBaseline] =
    useState<WorkoutExercise | null>(null);
  const [savingExercise, setSavingExercise] = useState(false);
  const [editingSession, setEditingSession] = useState(false);
  const [reorderingSection, setReorderingSection] =
    useState<WorkoutSection | null>(null);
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

  const mainItems = useMemo(
    () => items.filter((item) => item.section !== "warmup"),
    [items],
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
      setWarmup(sessionWarmupConfig(session));
    }
    setItems(workoutExercises.filter((item) => item.section !== "warmup"));
    setReady(true);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  function openExerciseEdit(item: WorkoutExercise) {
    const snapshot = cloneExercise(item);
    setExerciseBaseline(snapshot);
    setExerciseDraft(cloneExercise(item));
  }

  function dismissExerciseEdit() {
    setExerciseDraft(null);
    setExerciseBaseline(null);
    setSavingExercise(false);
  }

  function patchExerciseDraft(
    patch: Parameters<typeof updateWorkoutExercise>[1],
  ) {
    setExerciseDraft((current) => {
      if (!current) return current;
      return applyExercisePatch(current, patch);
    });
  }

  const exerciseDirty =
    exerciseDraft != null &&
    exerciseBaseline != null &&
    !sameExerciseConfig(exerciseDraft, exerciseBaseline);

  async function commitExerciseEdit() {
    if (!exerciseDraft || !exerciseDirty || savingExercise) {
      dismissExerciseEdit();
      return;
    }
    setSavingExercise(true);
    const next = exerciseDraft;
    try {
      const { rejectedCount } = await updateWorkoutExercise(next.id, {
        trackingMode: next.tracking_mode,
        sets: next.sets,
        targetReps: next.target_reps ?? null,
        targetDurationSec: next.target_duration_sec ?? null,
        loadKg: next.load_kg ?? null,
        restSec: next.rest_sec,
      });
      setItems((current) =>
        current.map((row) => (row.id === next.id ? next : row)),
      );
      dismissExerciseEdit();
      if (rejectedCount > 0) {
        showToast({ message: t("sessionEdit.recommendationsCleared") });
      }
    } finally {
      setSavingExercise(false);
    }
  }

  const estimatedDurationLabel = useMemo(
    () =>
      formatEstimatedDuration(
        estimateConfiguredSessionDurationSec(mainItems, warmup),
      ),
    [mainItems, warmup],
  );

  const warmupDurationLabel = warmup.enabled
    ? t("sessionEdit.warmupDuration", {
        duration: t("warmupConfig.minutes", { count: warmup.durationMin }),
      })
    : null;

  const warmupSummaryLabel = warmup.enabled
    ? [
        t("warmupConfig.minutes", { count: warmup.durationMin }),
        t(`warmupConfig.types.${warmup.type}`),
        warmup.band ? t("warmupConfig.band") : null,
        warmup.rope ? t("warmupConfig.rope") : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : t("sessionEdit.warmupEmpty");
  const reorderItems = useMemo(
    () =>
      draft.map((item) => ({
        id: item.id,
        title: displayExerciseName(item.exercise_name, t),
        subtitle: formatPrescription(item),
      })),
    [draft, t],
  );

  function startReordering(section: WorkoutSection) {
    setDraft(mainItems);
    setReorderingSection(section);
  }

  function cancelReordering() {
    setReorderingSection(null);
    setDragging(false);
  }

  async function saveOrder() {
    if (!id || !reorderingSection) return;
    const baseline = mainItems;
    const changed = draft.some((item, index) => item.id !== baseline[index]?.id);
    setItems(draft);
    setReorderingSection(null);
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
  const canStart =
    ready &&
    !reorderingSection &&
    programActive &&
    mainItems.length > 0 &&
    programId != null;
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
          reorderingSection ? (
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
                    mainItems.length === 0
                      ? t("sessionEdit.noExercises")
                      : t("sessionEdit.exerciseCount", {
                          count: mainItems.length,
                        })
                  }
                />
                {warmupDurationLabel ? (
                  <Pill label={warmupDurationLabel} />
                ) : null}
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
        ) : mainItems.length === 0 ? (
          <FadeIn>
            <Stack gap="md">
              <WarmupSummaryCard
                summary={warmupSummaryLabel}
                onPress={() => setEditingWarmupConfig(true)}
              />
              <EmptyState
                icon={icons.dumbbell}
                title={t("sessionEdit.emptyTitle")}
                body={t("sessionEdit.emptyBody")}
              />
            </Stack>
          </FadeIn>
        ) : (
          <FadeIn>
            <Stack gap="md">
              <WarmupSummaryCard
                summary={warmupSummaryLabel}
                onPress={() => setEditingWarmupConfig(true)}
              />

              <Stack gap="sm">
                <SectionHeader
                  title={t("sessionEdit.exercises")}
                  actionLabel={
                    mainItems.length > 1 && !reorderingSection
                      ? t("common.reorder")
                      : undefined
                  }
                  actionIcon={icons.reorder}
                  onAction={
                    mainItems.length > 1 && !reorderingSection
                      ? () => startReordering("main")
                      : undefined
                  }
                />
                {reorderingSection === "main" ? (
                  <>
                    <Text variant="caption">
                      {t("sessionEdit.reorderHint")}
                    </Text>
                    <ReorderList
                      items={reorderItems}
                      onReorder={applyDrop}
                      onDragActiveChange={setDragging}
                    />
                  </>
                ) : mainItems.length === 0 ? (
                  <Text variant="caption">{t("sessionEdit.emptyBody")}</Text>
                ) : (
                  mainItems.map((item, index) => (
                    <ExerciseCard
                      key={item.id}
                      index={index}
                      item={item}
                      onPress={() => openExerciseEdit(item)}
                    />
                  ))
                )}
              </Stack>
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
        initialWarmup={warmup}
        onCancel={() => setEditingSession(false)}
        onSubmit={async ({ name, weekdays: nextWeekdays, warmup: nextWarmup }) => {
          if (!id) return;
          await updateSession(id, {
            name,
            weekdays: nextWeekdays,
            warmup: nextWarmup,
          });
          setEditingSession(false);
          await reload();
        }}
      />

      <WarmupSheet
        visible={editingWarmupConfig}
        initialValue={warmup}
        onCancel={() => setEditingWarmupConfig(false)}
        onSubmit={async (value) => {
          if (!id) return;
          await updateSessionWarmup(id, value);
          setEditingWarmupConfig(false);
          await reload();
        }}
      />

      <Sheet
        visible={exerciseDraft != null}
        onDismiss={dismissExerciseEdit}
        size="fit"
      >
        {exerciseDraft ? (
          <>
            <Stack gap="xxs">
              <Text variant="eyebrow">{t("sessionEdit.editExercise")}</Text>
              <Text variant="title" numberOfLines={2}>
                {displayExerciseName(exerciseDraft.exercise_name, t)}
              </Text>
            </Stack>
            <>
                <Stack gap="xs">
                  <Text variant="label">{t("sessionEdit.trackedBy")}</Text>
                  <SegmentedControl
                    options={[...trackingModes]}
                    value={exerciseDraft.tracking_mode}
                    onChange={(trackingMode) =>
                      patchExerciseDraft({ trackingMode })
                    }
                  />
                </Stack>
                <View style={styles.grid}>
                  <Stepper
                    label={t("sessionEdit.sets")}
                    value={exerciseDraft.sets}
                    min={1}
                    onChange={(sets) => patchExerciseDraft({ sets })}
                  />
                  {exerciseDraft.tracking_mode === "reps" ? (
                    <Stepper
                      label={t("sessionEdit.trackingReps")}
                      value={exerciseDraft.target_reps ?? 8}
                      min={1}
                      onChange={(targetReps) =>
                        patchExerciseDraft({ targetReps })
                      }
                    />
                  ) : (
                    <Stepper
                      label={t("sessionEdit.seconds")}
                      value={exerciseDraft.target_duration_sec ?? 30}
                      min={5}
                      step={5}
                      onChange={(targetDurationSec) =>
                        patchExerciseDraft({ targetDurationSec })
                      }
                    />
                  )}
                </View>
                <View style={styles.grid}>
                  <Stepper
                    label={t("sessionEdit.loadKg")}
                    value={exerciseDraft.load_kg ?? 0}
                    min={0}
                    step={LOAD_EDIT_STEP_KG}
                    format={(value) =>
                      value === 0 ? t("common.none") : String(value)
                    }
                    onChange={(loadKg) =>
                      patchExerciseDraft({ loadKg: normalizeLoadKg(loadKg) })
                    }
                  />
                  <Stepper
                    label={t("sessionEdit.restSec")}
                    value={exerciseDraft.rest_sec}
                    min={0}
                    step={15}
                    onChange={(restSec) => patchExerciseDraft({ restSec })}
                  />
                </View>
            </>
            <Button
              label={t("common.save")}
              size="lg"
              loading={savingExercise}
              disabled={!exerciseDirty}
              onPress={() => {
                void commitExerciseEdit();
              }}
            />
            <Button
              label={t("common.cancel")}
              variant="tertiary"
              onPress={dismissExerciseEdit}
            />
            <Button
              label={t("sessionEdit.removeFromSession")}
              variant="destructive"
              size="sm"
              onPress={() => {
                const target = exerciseDraft;
                dismissExerciseEdit();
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

function WarmupSummaryCard({
  summary,
  onPress,
}: {
  summary: string;
  onPress: () => void;
}) {
  const t = useT();
  return (
    <Card onPress={onPress} accessibilityLabel={t("sessionEdit.warmup")}>
      <Stack gap="xxs">
        <Text variant="label">{t("sessionEdit.warmup")}</Text>
        <Text variant="caption">{summary}</Text>
        <Text variant="caption">{t("warmupConfig.generatedHint")}</Text>
      </Stack>
    </Card>
  );
}

function displayExerciseName(
  name: string | null | undefined,
  t: (scope: string) => string,
  fallbackKey: "exercise" | "thisExercise" = "exercise",
) {
  if (!name) return t(`common.${fallbackKey}`);
  return exerciseDisplayName(name);
}

function cloneExercise(item: WorkoutExercise): WorkoutExercise {
  return { ...item };
}

function sameExerciseConfig(a: WorkoutExercise, b: WorkoutExercise) {
  return (
    a.tracking_mode === b.tracking_mode &&
    a.sets === b.sets &&
    (a.target_reps ?? null) === (b.target_reps ?? null) &&
    (a.target_duration_sec ?? null) === (b.target_duration_sec ?? null) &&
    (a.load_kg ?? null) === (b.load_kg ?? null) &&
    a.rest_sec === b.rest_sec
  );
}

function applyExercisePatch(
  item: WorkoutExercise,
  patch: Parameters<typeof updateWorkoutExercise>[1],
): WorkoutExercise {
  const nextMode = patch.trackingMode ?? item.tracking_mode;
  const switching = nextMode !== item.tracking_mode;
  const defaults = switching ? defaultPrescription(nextMode) : null;

  let targetReps =
    patch.targetReps === undefined ? item.target_reps : patch.targetReps;
  let targetDurationSec =
    patch.targetDurationSec === undefined
      ? item.target_duration_sec
      : patch.targetDurationSec;
  let restSec = patch.restSec ?? item.rest_sec;

  if (switching && defaults) {
    if (nextMode === "reps") {
      targetReps = item.target_reps ?? defaults.targetReps ?? 8;
      targetDurationSec = null;
    } else {
      targetDurationSec =
        item.target_duration_sec ?? defaults.targetDurationSec ?? 30;
      targetReps = null;
    }
    restSec = patch.restSec ?? defaults.restSec;
  }

  return {
    ...item,
    tracking_mode: nextMode,
    sets: patch.sets ?? item.sets,
    target_reps: targetReps,
    target_duration_sec: targetDurationSec,
    load_kg: patch.loadKg === undefined ? item.load_kg : patch.loadKg,
    rest_sec: restSec,
  };
}

function createStyles() {
  return {
  meta: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: spacing.xs,
    marginTop: spacing.xxs,
  },
  grid: {
    flexDirection: "row" as const,
    gap: spacing.sm,
  },
};
}