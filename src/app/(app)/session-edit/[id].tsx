import { useCallback, useMemo, useState } from "react";
import type { ColorTokens } from "@/providers/theme-provider";
import { Pressable, StyleSheet, View } from "react-native";
import {
  Stack as RouterStack,
  router,
  useFocusEffect,
  useLocalSearchParams,
  type Href,
} from "expo-router";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { Pill } from "@/components/pill";
import { Icon, icons } from "@/components/icon";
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
import { formatWeekdaysShort, parseWeekdays } from "@/lib/weekdays";
import { normalizeScheduleMode, type ScheduleMode } from "@/lib/schedule-mode";
import { MoreMenu } from "@/components/more-menu";
import { SectionHeader } from "@/components/section-header";
import { ExerciseCard } from "@/components/exercise-card";
import { ReorderList } from "@/components/reorder-list";
import { formatEstimatedDuration, formatPrescription } from "@/lib/format";
import {
  estimateSessionDurationSec,
  estimateWarmupBlockDurationSec,
} from "@/lib/session-duration";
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
  type WorkoutSection,
} from "@/db/repositories";
import { useThemedStyles, spacing, typography } from "@/theme";
import { exerciseDisplayName } from "@/i18n/display";
import { useT } from "@/providers/i18n-provider";

export default function SessionEditScreen() {
  const styles = useThemedStyles(createStyles);
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [sessionName, setSessionName] = useState("");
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
  /** Warm-up block stays collapsed so main exercises stay above the fold. */
  const [warmupExpanded, setWarmupExpanded] = useState(false);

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

  const warmupItems = useMemo(
    () => items.filter((item) => item.section === "warmup"),
    [items],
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
    }
    setItems(workoutExercises);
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
    () => formatEstimatedDuration(estimateSessionDurationSec(items)),
    [items],
  );

  const warmupDurationRaw = useMemo(() => {
    if (warmupItems.length === 0) return null;
    const sec = estimateWarmupBlockDurationSec(warmupItems, {
      includeTransitionToMain: mainItems.length > 0,
    });
    return formatEstimatedDuration(sec);
  }, [warmupItems, mainItems.length]);

  const warmupDurationLabel = useMemo(() => {
    if (!warmupDurationRaw) return null;
    return t("sessionEdit.warmupDuration", { duration: warmupDurationRaw });
  }, [warmupDurationRaw, t]);

  const warmupSummaryLabel = useMemo(() => {
    if (warmupItems.length === 0 || !warmupDurationRaw) return null;
    return t("sessionEdit.warmupSummary", {
      count: warmupItems.length,
      duration: warmupDurationRaw,
    });
  }, [warmupItems.length, warmupDurationRaw, t]);

  const warmupDetailsOpen =
    warmupExpanded || reorderingSection === "warmup";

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
    if (section === "warmup") setWarmupExpanded(true);
    setDraft(section === "warmup" ? warmupItems : mainItems);
    setReorderingSection(section);
  }

  function cancelReordering() {
    setReorderingSection(null);
    setDragging(false);
  }

  async function saveOrder() {
    if (!id || !reorderingSection) return;
    const baseline = reorderingSection === "warmup" ? warmupItems : mainItems;
    const changed = draft.some((item, index) => item.id !== baseline[index]?.id);
    if (reorderingSection === "warmup") {
      setItems([...draft, ...mainItems]);
    } else {
      setItems([...warmupItems, ...draft]);
    }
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

  const openWarmupLibrary = () => {
    if (!id) return;
    router.push({
      pathname: "/(app)/warmup-library",
      params: { sessionId: id },
    } as unknown as Href);
  };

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
    items.length > 0 &&
    programId != null;
  const editingWarmup = exerciseDraft?.section === "warmup";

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
        ) : items.length === 0 ? (
          <FadeIn>
            <Stack gap="md">
              <Stack gap="sm">
                <SectionHeader
                  title={t("sessionEdit.warmup")}
                  actionLabel={t("sessionEdit.addWarmup")}
                  actionIcon={icons.plus}
                  onAction={openWarmupLibrary}
                />
                <Text variant="caption">{t("sessionEdit.warmupEmpty")}</Text>
              </Stack>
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
              <Stack gap="sm">
                {warmupItems.length === 0 ? (
                  <>
                    <SectionHeader
                      title={t("sessionEdit.warmup")}
                      actionLabel={
                        reorderingSection
                          ? undefined
                          : t("sessionEdit.addWarmup")
                      }
                      actionIcon={icons.plus}
                      onAction={
                        reorderingSection ? undefined : openWarmupLibrary
                      }
                    />
                    <Text variant="caption">
                      {t("sessionEdit.warmupEmpty")}
                    </Text>
                  </>
                ) : (
                  <>
                    <Card padded={false} style={styles.warmupList}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                          warmupDetailsOpen
                            ? t("sessionEdit.warmupCollapse")
                            : t("sessionEdit.warmupExpandA11y")
                        }
                        accessibilityState={{ expanded: warmupDetailsOpen }}
                        disabled={reorderingSection === "warmup"}
                        onPress={() =>
                          setWarmupExpanded((open) => !open)
                        }
                        style={({ pressed }) => [
                          styles.warmupSummary,
                          pressed && reorderingSection !== "warmup"
                            ? styles.warmupRowPressed
                            : null,
                        ]}
                      >
                        <View style={styles.warmupSummaryCopy}>
                          <Text variant="label">
                            {t("sessionEdit.warmup")}
                          </Text>
                          {warmupSummaryLabel ? (
                            <Text variant="caption">
                              {warmupSummaryLabel}
                            </Text>
                          ) : null}
                        </View>
                        <Icon
                          name={
                            warmupDetailsOpen
                              ? icons.chevronUp
                              : icons.chevronDown
                          }
                          size={14}
                          tone="muted"
                        />
                      </Pressable>
                      {warmupDetailsOpen ? (
                        <>
                          <View style={styles.warmupSeparator} />
                          {reorderingSection === "warmup" ? (
                            <View style={styles.warmupReorderPad}>
                              <Text variant="caption">
                                {t("sessionEdit.reorderHint")}
                              </Text>
                              <ReorderList
                                items={reorderItems}
                                onReorder={applyDrop}
                                onDragActiveChange={setDragging}
                              />
                            </View>
                          ) : (
                            warmupItems.map((item, index) => {
                              const name = displayExerciseName(
                                item.exercise_name,
                                t,
                              );
                              const last =
                                index === warmupItems.length - 1;
                              return (
                                <View key={item.id}>
                                  <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel={t(
                                      "exerciseCard.editA11y",
                                      { name },
                                    )}
                                    onPress={() => openExerciseEdit(item)}
                                    style={({ pressed }) => [
                                      styles.warmupRow,
                                      pressed
                                        ? styles.warmupRowPressed
                                        : null,
                                    ]}
                                  >
                                    <Text
                                      style={styles.warmupIndex}
                                      tabular
                                    >
                                      {String(index + 1).padStart(2, "0")}
                                    </Text>
                                    <Text
                                      style={styles.warmupName}
                                      numberOfLines={1}
                                    >
                                      {name}
                                    </Text>
                                    <Text
                                      style={styles.warmupDuration}
                                      tabular
                                    >
                                      {item.target_duration_sec ?? 30}s
                                    </Text>
                                    <Icon
                                      name={icons.chevronRight}
                                      size={12}
                                      tone="muted"
                                    />
                                  </Pressable>
                                  {!last ? (
                                    <View
                                      style={styles.warmupSeparator}
                                    />
                                  ) : null}
                                </View>
                              );
                            })
                          )}
                        </>
                      ) : null}
                    </Card>
                    {warmupDetailsOpen &&
                    reorderingSection !== "warmup" ? (
                      <View style={styles.warmupExpandedActions}>
                        <Button
                          label={t("sessionEdit.addWarmup")}
                          variant="tertiary"
                          size="sm"
                          icon={icons.plus}
                          onPress={openWarmupLibrary}
                        />
                        {warmupItems.length > 1 ? (
                          <Button
                            label={t("common.reorder")}
                            variant="tertiary"
                            size="sm"
                            icon={icons.reorder}
                            onPress={() => startReordering("warmup")}
                          />
                        ) : null}
                      </View>
                    ) : null}
                  </>
                )}
              </Stack>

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
        onCancel={() => setEditingSession(false)}
        onSubmit={async ({ name, weekdays: nextWeekdays }) => {
          if (!id) return;
          await updateSession(id, { name, weekdays: nextWeekdays });
          setEditingSession(false);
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
              <Text variant="eyebrow">
                {editingWarmup
                  ? t("sessionEdit.editWarmup")
                  : t("sessionEdit.editExercise")}
              </Text>
              <Text variant="title" numberOfLines={2}>
                {displayExerciseName(exerciseDraft.exercise_name, t)}
              </Text>
            </Stack>
            {editingWarmup ? (
              <View style={styles.grid}>
                <Stepper
                  label={t("sessionEdit.seconds")}
                  value={exerciseDraft.target_duration_sec ?? 30}
                  min={5}
                  step={5}
                  onChange={(targetDurationSec) =>
                    patchExerciseDraft({ targetDurationSec })
                  }
                />
                <Stepper
                  label={t("sessionEdit.restSec")}
                  value={exerciseDraft.rest_sec}
                  min={0}
                  step={5}
                  onChange={(restSec) => patchExerciseDraft({ restSec })}
                />
              </View>
            ) : (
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
            )}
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
  if (item.section === "warmup") {
    return {
      ...item,
      tracking_mode: "duration",
      sets: 1,
      target_reps: null,
      target_duration_sec:
        patch.targetDurationSec === undefined
          ? item.target_duration_sec
          : patch.targetDurationSec,
      load_kg: null,
      rest_sec: patch.restSec ?? item.rest_sec,
    };
  }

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

function createStyles(colors: ColorTokens) {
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
  warmupSummary: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  warmupSummaryCopy: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  warmupExpandedActions: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: spacing.xs,
  },
  warmupList: {
    overflow: "hidden" as const,
  },
  warmupReorderPad: {
    gap: spacing.sm,
    padding: spacing.md,
  },
  warmupRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 40,
  },
  warmupRowPressed: {
    backgroundColor: colors.surfaceRaised,
  },
  warmupIndex: {
    fontFamily: typography.family.medium,
    fontSize: typography.size.caption,
    color: colors.textMuted,
    width: 22,
  },
  warmupName: {
    flex: 1,
    fontFamily: typography.family.medium,
    fontSize: typography.size.body,
    color: colors.text,
    minWidth: 0,
  },
  warmupDuration: {
    fontFamily: typography.family.medium,
    fontSize: typography.size.caption,
    color: colors.textSecondary,
  },
  warmupSeparator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.hairline,
    marginLeft: spacing.md + 22 + spacing.sm,
  },
};
}