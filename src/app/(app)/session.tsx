import { useEffect, useRef, useState } from "react";
import {
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import * as Haptics from "@/lib/haptics";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { IconButton } from "@/components/icon-button";
import { IconWell } from "@/components/icon-well";
import { Card } from "@/components/card";
import { Chip } from "@/components/chip";
import { Pill } from "@/components/pill";
import { SegmentedControl } from "@/components/segmented-control";
import { SegmentedProgress } from "@/components/segmented-progress";
import { RestRing } from "@/components/rest-ring";
import { StatSummary } from "@/components/stat-summary";
import { Stepper } from "@/components/stepper";
import { TextField } from "@/components/text-field";
import { Sheet } from "@/components/sheet";
import { Icon, icons } from "@/components/icon";
import { Skeleton } from "@/components/skeleton";
import { colors, radius, spacing } from "@/theme";
import { loadActiveSession } from "@/db/repositories";
import { showDialog } from "@/lib/dialog";
import { confirmLeaveSession } from "@/lib/confirm-discard";
import { formatDuration, formatPrescription, formatTarget } from "@/lib/format";
import { useCountdownBeeps } from "@/hooks/use-countdown-beeps";
import { initTimerSounds } from "@/lib/timer-sound";
import {
  completeCurrentSet,
  endRest,
  extendRest,
  finishSession,
  jumpToExercise,
  pauseSession,
  resumeSession,
  skipExercise,
  startSession,
  type ActiveSetState,
} from "@/domain/session/runtime";

const FEELS = [
  { value: "Easy", label: "Easy" },
  { value: "Solid", label: "Solid" },
  { value: "Hard", label: "Hard" },
] as const;

type Feel = (typeof FEELS)[number]["value"];

/** How far the reps stepper may stray from the plan, in either direction. */
const MAX_REPS_DELTA = 5;

export default function SessionScreen() {
  const params = useLocalSearchParams<{
    sessionId?: string;
    programId?: string;
  }>();
  const [state, setState] = useState<ActiveSetState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [feel, setFeel] = useState<Feel | null>(null);
  const [comment, setComment] = useState("");
  const [skipReason, setSkipReason] = useState("");
  const [pain, setPain] = useState(false);
  const [painExerciseId, setPainExerciseId] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const [repsDelta, setRepsDelta] = useState(0);
  const [restTotal, setRestTotal] = useState(1);
  const busy = useRef(false);
  const restEnding = useRef(false);
  const lastRestEnd = useRef<number | null>(null);

  useEffect(() => {
    activateKeepAwakeAsync("liftr-session");
    // Finish decoding before the first rest so play() stays synchronous.
    void initTimerSounds();
    return () => {
      deactivateKeepAwake("liftr-session");
    };
  }, []);

  // Faster clock while a timer runs so the digit flips near the true second.
  // 100ms keeps the lag imperceptible without re-rendering the screen 20x/s.
  const tickMs =
    state?.pausedAt == null &&
    (state?.phase === "rest" ||
      state?.exercises[state.exerciseIndex]?.tracking_mode === "duration")
      ? 100
      : 1000;
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), tickMs);
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") setNow(Date.now());
    });
    return () => {
      clearInterval(id);
      subscription.remove();
    };
  }, [tickMs]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const existing = await loadActiveSession<ActiveSetState>();
        if (cancelled) return;
        if (existing && existing.phase !== "done") {
          setState(existing);
          if (existing.phase === "review") setReviewOpen(true);
          return;
        }
        if (!params.sessionId) {
          setError("Missing session");
          return;
        }
        const started = await startSession(params.sessionId, params.programId);
        if (!cancelled) setState(started);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Could not start session");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.sessionId, params.programId]);

  useEffect(() => {
    if (!state || state.phase !== "rest" || state.restEndsAt == null) {
      restEnding.current = false;
      lastRestEnd.current = null;
      return;
    }
    if (state.pausedAt != null) return;
    if (now < state.restEndsAt || restEnding.current) return;
    restEnding.current = true;
    void endRest(state).then(setState);
  }, [now, state]);

  // Track the full rest length (including +15s extensions) for the ring.
  const phase = state?.phase;
  const restEndsAt = state?.restEndsAt;
  useEffect(() => {
    if (phase !== "rest" || restEndsAt == null) return;
    const previous = lastRestEnd.current;
    if (previous == null) {
      setRestTotal(Math.max(1, Math.round((restEndsAt - Date.now()) / 1000)));
    } else if (restEndsAt > previous) {
      const extra = Math.round((restEndsAt - previous) / 1000);
      setRestTotal((total) => total + extra);
    }
    lastRestEnd.current = restEndsAt;
  }, [phase, restEndsAt]);

  async function run(action: () => Promise<ActiveSetState>) {
    if (busy.current) return;
    busy.current = true;
    try {
      const next = await action();
      if (next.phase === "review") setReviewOpen(true);
      setState(next);
      setRepsDelta(0);
    } finally {
      busy.current = false;
    }
  }

  const current = state?.exercises[state.exerciseIndex];
  const clock = state?.pausedAt ?? now;
  const elapsedSec =
    state?.workStartedAt != null
      ? Math.max(0, Math.floor((clock - state.workStartedAt) / 1000))
      : null;
  const restRemaining =
    state?.restEndsAt != null
      ? Math.max(0, Math.ceil((state.restEndsAt - clock) / 1000))
      : 0;

  const durationTargetSec = current?.target_duration_sec ?? 0;
  const countdownEndsAt =
    state?.pausedAt != null
      ? null
      : state?.phase === "rest" && state.restEndsAt != null
        ? state.restEndsAt
        : state?.phase === "work" &&
            current?.tracking_mode === "duration" &&
            state.workStartedAt != null &&
            durationTargetSec > 0
          ? state.workStartedAt + durationTargetSec * 1000
          : null;

  useCountdownBeeps(countdownEndsAt, countdownEndsAt != null);

  if (error) {
    return (
      <Screen safe>
        <Stack gap="md">
          <Text style={styles.danger}>{error}</Text>
          <Button label="Close" onPress={() => router.back()} />
        </Stack>
      </Screen>
    );
  }

  if (!state || !current) {
    return (
      <Screen safe>
        <Stack gap="md" style={styles.loading}>
          <Skeleton height={12} width="40%" />
          <Skeleton height={36} width="70%" />
          <Skeleton height={64} width="50%" />
        </Stack>
      </Screen>
    );
  }

  if (state.phase === "review" || reviewOpen) {
    const finish = async (withReview: boolean) => {
      if (busy.current) return;
      if (withReview && pain && !painExerciseId) {
        setReviewError("Choose the exercise that hurt.");
        return;
      }
      busy.current = true;
      try {
        if (!withReview) {
          await finishSession(state);
        } else {
          await finishSession(state, {
            feel: feel || undefined,
            comment: comment || undefined,
            pain,
            painExerciseId: pain ? (painExerciseId ?? undefined) : undefined,
            skipReason: skipReason || undefined,
          });
        }
        router.replace("/(app)/(tabs)/home");
      } catch {
        setReviewError("Could not save the session. Try again.");
      } finally {
        busy.current = false;
      }
    };

    return (
      <Screen
        safe
        footer={
          <>
            <Button
              size="lg"
              label="Save & finish"
              onPress={() => {
                void finish(true);
              }}
            />
            <Button
              label="Skip review"
              variant="tertiary"
              onPress={() => {
                void finish(false);
              }}
            />
          </>
        }
      >
        <Stack gap="lg">
          <Stack gap="xs" style={styles.reviewHeader}>
            <IconWell icon={icons.checkmark} tone="accent" size={56} round />
            <Text variant="eyebrow">Session complete</Text>
            <Text variant="largeTitle">Nice work</Text>
          </Stack>

          <StatSummary
            items={[
              {
                label: "Time",
                value: formatDuration(
                  (state.finishedAt ?? clock) - state.startedAt,
                ),
              },
              { label: "Exercises", value: state.exercises.length },
              {
                label: "Sets",
                value: state.exercises.reduce((sum, e) => sum + e.sets, 0),
              },
            ]}
          />
          {state.hadSkip ? (
            <Pill
              label="Some sets were skipped"
              tone="warning"
              icon={icons.skip}
            />
          ) : null}

          <Stack gap="xs">
            <Text variant="heading">How did it feel?</Text>
            <SegmentedControl
              options={FEELS}
              value={feel}
              onChange={(value) =>
                setFeel((cur) => (cur === value ? null : value))
              }
            />
          </Stack>

          <TextField
            label="Comment (optional)"
            value={comment}
            onChangeText={setComment}
            placeholder="Anything worth remembering?"
            multiline
          />

          <Card>
            <View style={styles.painRow}>
              <IconWell icon={icons.warning} tone="warning" />
              <View style={styles.flex}>
                <Text>Something hurt</Text>
                <Text variant="caption">
                  We will not push this exercise next time.
                </Text>
              </View>
              <Switch
                accessibilityLabel="Flag pain"
                value={pain}
                onValueChange={(value) => {
                  setPain(value);
                  setReviewError(null);
                }}
                trackColor={{
                  false: colors.surfacePressed,
                  true: colors.warning,
                }}
                thumbColor={colors.white}
                ios_backgroundColor={colors.surfacePressed}
              />
            </View>
            {pain ? (
              <View style={styles.painChoices}>
                <Text variant="label">Which exercise?</Text>
                <View style={styles.chipWrap}>
                  {state.exercises.map((exercise) => (
                    <Chip
                      key={exercise.id}
                      label={exercise.exercise_name ?? "Exercise"}
                      selected={painExerciseId === exercise.exercise_id}
                      onPress={() => setPainExerciseId(exercise.exercise_id)}
                    />
                  ))}
                </View>
              </View>
            ) : null}
          </Card>

          {state.hadSkip ? (
            <TextField
              label="Why did you skip?"
              value={skipReason}
              onChangeText={setSkipReason}
            />
          ) : null}
          {reviewError ? (
            <Text variant="caption" style={styles.danger}>
              {reviewError}
            </Text>
          ) : null}
        </Stack>
      </Screen>
    );
  }

  const paused = state.pausedAt != null;
  const isRest = state.phase === "rest";
  const isDuration = current.tracking_mode === "duration";
  const durationTarget = current.target_duration_sec ?? 0;
  const durationRemaining =
    elapsedSec == null
      ? durationTarget
      : Math.max(0, durationTarget - elapsedSec);
  const durationOver =
    elapsedSec != null && durationTarget > 0 && elapsedSec > durationTarget;
  const plannedReps = current.target_reps ?? 0;
  const reps = Math.max(0, plannedReps + repsDelta);

  return (
    <>
      <Screen scroll={false} safe style={styles.root}>
        <Stack gap="sm">
          <View style={styles.topBar}>
            <IconButton
              icon={icons.list}
              label="Session list"
              variant="filled"
              onPress={() => setListOpen(true)}
            />
            <Text variant="label" tabular>
              Exercise {state.exerciseIndex + 1} of {state.exercises.length}
            </Text>
            <View style={styles.topActions}>
              <IconButton
                icon={icons.pause}
                label="Pause session"
                variant="filled"
                onPress={() => {
                  void run(() => pauseSession(state));
                }}
              />
              <IconButton
                icon={icons.close}
                label="Leave session"
                variant="filled"
                tone="default"
                onPress={() =>
                  confirmLeaveSession(state, () =>
                    router.replace("/(app)/(tabs)/home"),
                  )
                }
              />
            </View>
          </View>
          <SegmentedProgress segments={exerciseSegments(state)} />
        </Stack>

        {paused ? (
          <>
            <View style={styles.center}>
              <IconWell icon={icons.pause} tone="accent" size={56} round />
              <Text variant="eyebrow">Paused</Text>
              <Text variant="display" tabular>
                {formatDuration(clock - state.startedAt)}
              </Text>
              <Text variant="bodySecondary">Timers are on hold</Text>
            </View>
            <Button
              size="lg"
              label="Resume"
              icon={icons.play}
              style={styles.done}
              onPress={() => {
                void run(() => resumeSession(state));
              }}
            />
          </>
        ) : (
          <>
            {isRest ? (
              <View style={styles.center}>
                <RestRing
                  endsAt={state.restEndsAt ?? clock}
                  totalSec={restTotal}
                  remainingSec={restRemaining}
                  paused={paused}
                />
                <Card tone="raised" style={styles.upNext}>
                  <Stack gap="xxs">
                    <Text variant="eyebrow">Up next</Text>
                    <Text variant="heading" numberOfLines={1}>
                      {current.exercise_name}
                    </Text>
                    <Text variant="bodySecondary" tabular>
                      Set {state.setIndex + 1} of {current.sets} ·{" "}
                      {formatTarget(current)}
                    </Text>
                  </Stack>
                </Card>
              </View>
            ) : (
              <View style={styles.center}>
                <Text variant="eyebrow">
                  Set {state.setIndex + 1} of {current.sets}
                </Text>
                <Text
                  variant="headline"
                  style={styles.centerText}
                  numberOfLines={2}
                >
                  {current.exercise_name}
                </Text>

                {isDuration ? (
                  <View style={styles.target}>
                    <Text variant="display" tabular>
                      {durationOver
                        ? `+${(elapsedSec ?? 0) - durationTarget}`
                        : durationRemaining}
                    </Text>
                    <Text variant="bodySecondary">
                      {durationOver ? "seconds over target" : "seconds left"}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.target}>
                    <Text variant="display" tabular>
                      {reps}
                    </Text>
                    <Text variant="bodySecondary">
                      {reps === 1 ? "rep" : "reps"}
                      {repsDelta !== 0 ? ` · planned ${plannedReps}` : ""}
                    </Text>
                  </View>
                )}

                {current.load_kg ? (
                  // Pill pins itself to flex-start, so centre it via a wrapper.
                  <View style={styles.target}>
                    <Pill label={`${current.load_kg} kg`} />
                  </View>
                ) : null}

                {!isDuration ? (
                  <View style={styles.stepperWrap}>
                    <Stepper
                      variant="inline"
                      label="Reps"
                      value={reps}
                      min={Math.max(0, plannedReps - MAX_REPS_DELTA)}
                      max={plannedReps + MAX_REPS_DELTA}
                      format={(value) => `${value} reps`}
                      onChange={(value) => setRepsDelta(value - plannedReps)}
                    />
                  </View>
                ) : null}
                <SetDots total={current.sets} done={state.setIndex} />
              </View>
            )}

            <Stack gap="md">
              {isRest ? (
                <>
                  <Button
                    size="lg"
                    label="Skip rest"
                    onPress={() => {
                      void run(() => endRest(state));
                    }}
                  />
                  <Button
                    label="Add 15 seconds"
                    variant="secondary"
                    onPress={() => {
                      void run(() => extendRest(state, 15));
                    }}
                  />
                </>
              ) : (
                <>
                  <Button
                    size="lg"
                    label="Done"
                    icon={icons.checkmark}
                    style={styles.done}
                    onPress={() => {
                      void run(async () => {
                        await Haptics.impactAsync(
                          Haptics.ImpactFeedbackStyle.Medium,
                        );
                        return completeCurrentSet(state, {
                          repsDelta,
                          actualDurationSec: isDuration
                            ? (elapsedSec ?? current.target_duration_sec ?? 0)
                            : undefined,
                        });
                      });
                    }}
                  />
                  <Button
                    label="Skip…"
                    variant="tertiary"
                    size="sm"
                    style={styles.skip}
                    haptic={false}
                    onPress={() => {
                      showDialog({
                        title: "Skip",
                        icon: icons.skip,
                        actions: [
                          {
                            label: "Skip this set",
                            variant: "secondary",
                            onPress: () => {
                              void run(() =>
                                completeCurrentSet(state, { skip: true }),
                              );
                            },
                          },
                          {
                            label: "Skip this exercise",
                            variant: "destructive",
                            onPress: () => {
                              void run(() => skipExercise(state));
                            },
                          },
                          { label: "Cancel", variant: "tertiary" },
                        ],
                      });
                    }}
                  />
                </>
              )}
              {!isRest ? (
                <Text variant="caption" style={styles.centerText}>
                  Next: {upcomingLabel(state)}
                </Text>
              ) : null}
            </Stack>
          </>
        )}
      </Screen>

      <Sheet visible={listOpen} onDismiss={() => setListOpen(false)}>
        <Text variant="title">This session</Text>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={styles.list}
        >
          <Stack gap="xxs">
            {state.exercises.map((exercise, index) => {
              const done = index < state.exerciseIndex;
              const now_ = index === state.exerciseIndex;
              return (
                <Pressable
                  key={exercise.id}
                  accessibilityRole="button"
                  disabled={index <= state.exerciseIndex}
                  onPress={() => {
                    showDialog({
                      title: "Skip ahead?",
                      message: `Remaining sets before ${exercise.exercise_name ?? "that exercise"} will be marked skipped.`,
                      icon: icons.skip,
                      iconTone: "warning",
                      actions: [
                        {
                          label: "Skip ahead",
                          variant: "destructive",
                          onPress: () => {
                            setListOpen(false);
                            void run(() => jumpToExercise(state, index));
                          },
                        },
                        { label: "Cancel", variant: "tertiary" },
                      ],
                    });
                  }}
                  style={[styles.listRow, now_ && styles.listRowActive]}
                >
                  <IconWell
                    icon={
                      done ? icons.checkmark : now_ ? icons.play : icons.circle
                    }
                    tone={now_ ? "accent" : "neutral"}
                    size={32}
                    round
                  />
                  <View style={styles.flex}>
                    <Text
                      numberOfLines={1}
                      style={done ? styles.doneText : undefined}
                    >
                      {exercise.exercise_name}
                    </Text>
                    <Text variant="caption" numberOfLines={1}>
                      {formatPrescription(exercise)}
                    </Text>
                  </View>
                  {now_ ? (
                    <View style={{ alignSelf: "center" }}>
                      <Pill label="Now" tone="accent" />
                    </View>
                  ) : null}
                  {!done && !now_ ? (
                    <Icon name={icons.skip} size={14} tone="muted" />
                  ) : null}
                </Pressable>
              );
            })}
          </Stack>
        </ScrollView>
      </Sheet>
    </>
  );
}

function SetDots({ total, done }: { total: number; done: number }) {
  return (
    <View
      style={styles.dots}
      accessibilityLabel={`Set ${done + 1} of ${total}`}
    >
      {Array.from({ length: total }, (_, index) => (
        <View
          key={index}
          style={[
            styles.dot,
            index < done && styles.dotDone,
            index === done && styles.dotCurrent,
          ]}
        />
      ))}
    </View>
  );
}

/** Per-exercise progress: finished exercises are full, the current one is partial. */
function exerciseSegments(state: ActiveSetState) {
  return state.exercises.map((exercise, index) => {
    if (index < state.exerciseIndex) return 1;
    if (index > state.exerciseIndex) return 0;
    return exercise.sets > 0 ? state.setIndex / exercise.sets : 0;
  });
}

function upcomingLabel(state: ActiveSetState) {
  const current = state.exercises[state.exerciseIndex];
  if (!current) return "Finish";
  if (state.setIndex + 1 < current.sets) {
    return `${current.exercise_name ?? "This exercise"} · set ${state.setIndex + 2}`;
  }
  return state.exercises[state.exerciseIndex + 1]?.exercise_name ?? "Finish";
}

const styles = StyleSheet.create({
  root: {
    justifyContent: "space-between",
  },
  flex: {
    flex: 1,
  },
  loading: {
    paddingTop: spacing.xl,
  },
  danger: {
    color: colors.danger,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  topActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  centerText: {
    textAlign: "center",
  },
  target: {
    alignItems: "center",
    marginVertical: spacing.xs,
  },
  upNext: {
    alignSelf: "stretch",
    marginTop: spacing.lg,
  },
  stepperWrap: {
    alignSelf: "center",
    marginTop: spacing.md,
    padding: 4,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    minWidth: 220,
  },
  done: {
    minHeight: 64,
  },
  skip: {
    marginBottom: spacing.xs,
  },
  dots: {
    flexDirection: "row",
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceRaised,
  },
  dotDone: {
    backgroundColor: colors.accent,
  },
  dotCurrent: {
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: colors.accent,
  },
  reviewHeader: {
    alignItems: "center",
    paddingTop: spacing.md,
  },
  painRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  painChoices: {
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  list: {
    maxHeight: 480,
  },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 56,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    borderCurve: "continuous",
  },
  listRowActive: {
    backgroundColor: colors.surfaceRaised,
  },
  doneText: {
    color: colors.textMuted,
  },
});
