import { useEffect, useRef, useState } from "react";
import type { ColorTokens } from "@/providers/theme-provider";
import {
  AppState,
  Pressable,
  ScrollView,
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
import { Pill } from "@/components/pill";
import { SegmentedProgress } from "@/components/segmented-progress";
import { RestRing } from "@/components/rest-ring";
import { Stepper } from "@/components/stepper";
import { Sheet } from "@/components/sheet";
import { SessionComplete } from "@/components/session-complete";
import { ExerciseDemo } from "@/components/exercise-demo";
import { Icon, icons } from "@/components/icon";
import { Skeleton } from "@/components/skeleton";
import { useThemedStyles, radius, spacing } from "@/theme";
import { loadActiveSession } from "@/db/repositories";
import { exerciseMediaSource } from "@/data/exercise-media";
import { showDialog } from "@/lib/dialog";
import { confirmLeaveSession } from "@/lib/confirm-discard";
import { formatDuration, formatPrescription, formatTarget } from "@/lib/format";
import { useCountdownBeeps } from "@/hooks/use-countdown-beeps";
import { initTimerSounds } from "@/lib/timer-sound";
import {
  completeCurrentSet,
  endRest,
  exerciseSection,
  extendRest,
  jumpToExercise,
  pauseSession,
  resumeSession,
  skipExercise,
  skipWarmup,
  startSession,
  type ActiveSetState,
} from "@/domain/session/runtime";
import { exerciseDisplayName } from "@/i18n/display";
import { subscribePersonalRecord } from "@/domain/gamification/events";
import { formatPrValue } from "@/domain/gamification/format";
import { showToast } from "@/lib/toast";
import { useT } from "@/providers/i18n-provider";

/** How far the reps stepper may stray from the plan, in either direction. */
const MAX_REPS_DELTA = 5;

export default function SessionScreen() {
  const styles = useThemedStyles(createStyles);
  const t = useT();
  const params = useLocalSearchParams<{
    sessionId?: string;
    programId?: string;
  }>();
  const [state, setState] = useState<ActiveSetState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [repsDelta, setRepsDelta] = useState(0);
  const [restTotal, setRestTotal] = useState(1);
  const busy = useRef(false);
  const restEnding = useRef(false);
  const durationEnding = useRef(false);
  const lastRestEnd = useRef<number | null>(null);

  useEffect(() => {
    activateKeepAwakeAsync("liftr-session");
    // Finish decoding before the first rest so play() stays synchronous.
    void initTimerSounds();
    return () => {
      deactivateKeepAwake("liftr-session");
    };
  }, []);

  // A new best mid-session: crisp haptic and a quiet toast, no interruption.
  useEffect(() => {
    return subscribePersonalRecord((event) => {
      void Haptics.recordAsync();
      showToast({
        tone: "accent",
        message: t("gamification.prToast", {
          name: exerciseDisplayName(event.exerciseName),
          value: formatPrValue(event.metric, event.value),
        }),
      });
    });
  }, [t]);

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
          setError(t("session.missing"));
          return;
        }
        const started = await startSession(params.sessionId, params.programId);
        if (!cancelled) setState(started);
      } catch (e) {
        if (!cancelled) {
          setError(
            e instanceof Error ? e.message : t("session.startFailed"),
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.sessionId, params.programId, t]);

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

  // Duration sets finish at 0 — no overtime; advance to rest / next set.
  useEffect(() => {
    if (
      !state ||
      state.phase !== "work" ||
      state.pausedAt != null ||
      state.workStartedAt == null
    ) {
      durationEnding.current = false;
      return;
    }
    const exercise = state.exercises[state.exerciseIndex];
    if (exercise?.tracking_mode !== "duration") {
      durationEnding.current = false;
      return;
    }
    const targetSec = exercise.target_duration_sec ?? 0;
    if (targetSec <= 0) {
      durationEnding.current = false;
      return;
    }
    const endsAt = state.workStartedAt + targetSec * 1000;
    if (now < endsAt || durationEnding.current) return;
    durationEnding.current = true;
    void run(async () => {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      return completeCurrentSet(state, { actualDurationSec: targetSec });
    });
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
          <Button label={t("common.close")} onPress={() => router.back()} />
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
    return <SessionComplete state={state} clock={clock} />;
  }

  const paused = state.pausedAt != null;
  const isRest = state.phase === "rest";
  const isDuration = current.tracking_mode === "duration";
  const inWarmup = exerciseSection(current) === "warmup";
  const showSetCounter = current.sets > 1;
  const durationTarget = current.target_duration_sec ?? 0;
  const durationRemaining =
    elapsedSec == null
      ? durationTarget
      : Math.max(0, durationTarget - elapsedSec);
  const plannedReps = current.target_reps ?? 0;
  const reps = Math.max(0, plannedReps + repsDelta);
  const currentName = displayName(current.exercise_name, t("common.exercise"));
  const demoSource = exerciseMediaSource(current.exercise_name);

  return (
    <>
      <Screen scroll={false} safe style={styles.root}>
        <Stack gap="sm">
          <View style={styles.topBar}>
            <IconButton
              icon={icons.list}
              label={t("session.list")}
              variant="filled"
              onPress={() => setListOpen(true)}
            />
            <View style={styles.topCenter}>
              {inWarmup ? (
                <Pill label={t("session.warmup")} tone="accent" />
              ) : null}
              <Text variant="label" tabular>
                {t("session.exerciseOf", {
                  current: state.exerciseIndex + 1,
                  total: state.exercises.length,
                })}
              </Text>
            </View>
            <View style={styles.topActions}>
              <IconButton
                icon={icons.pause}
                label={t("session.pause")}
                variant="filled"
                onPress={() => {
                  void run(() => pauseSession(state));
                }}
              />
              <IconButton
                icon={icons.close}
                label={t("session.leave")}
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
              <Text variant="eyebrow">{t("session.paused")}</Text>
              <Text variant="display" tabular>
                {formatDuration(clock - state.startedAt)}
              </Text>
              <Text variant="bodySecondary">{t("session.timersOnHold")}</Text>
            </View>
            <Button
              size="lg"
              label={t("common.resume")}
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
                    <Text variant="eyebrow">{t("session.upNext")}</Text>
                    {demoSource ? (
                      <View style={styles.upNextDemo}>
                        <ExerciseDemo
                          source={demoSource}
                          size="md"
                          accessibilityLabel={currentName}
                        />
                      </View>
                    ) : null}
                    <Text variant="heading" numberOfLines={1}>
                      {currentName}
                    </Text>
                    <Text variant="bodySecondary" tabular>
                      {t("session.setOf", {
                        current: state.setIndex + 1,
                        total: current.sets,
                      })}{" "}
                      · {formatTarget(current)}
                    </Text>
                  </Stack>
                </Card>
              </View>
            ) : (
              <View style={styles.center}>
                {showSetCounter ? (
                  <Text variant="eyebrow">
                    {t("session.setOf", {
                      current: state.setIndex + 1,
                      total: current.sets,
                    })}
                  </Text>
                ) : inWarmup ? (
                  <Text variant="eyebrow">{t("session.warmup")}</Text>
                ) : null}
                {demoSource ? (
                  <ExerciseDemo
                    source={demoSource}
                    size="lg"
                    accessibilityLabel={currentName}
                  />
                ) : null}
                <Text
                  variant="headline"
                  style={styles.centerText}
                  numberOfLines={2}
                >
                  {currentName}
                </Text>

                {isDuration ? (
                  <View style={styles.target}>
                    <Text variant="display" tabular>
                      {durationRemaining}
                    </Text>
                    <Text variant="bodySecondary">
                      {t("session.secondsLeft")}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.repsControl}>
                    <Stepper
                      variant="inline"
                      size="hero"
                      label={t("session.reps")}
                      value={reps}
                      min={Math.max(0, plannedReps - MAX_REPS_DELTA)}
                      max={plannedReps + MAX_REPS_DELTA}
                      format={(value) => String(value)}
                      onChange={(value) => setRepsDelta(value - plannedReps)}
                    />
                    <Text variant="bodySecondary" style={styles.centerText}>
                      {t("session.rep", { count: reps })}
                      {repsDelta !== 0
                        ? ` · ${t("session.plannedReps", { count: plannedReps })}`
                        : ""}
                    </Text>
                  </View>
                )}

                {current.load_kg ? (
                  // Pill pins itself to flex-start, so centre it via a wrapper.
                  <View style={styles.target}>
                    <Pill label={`${current.load_kg} kg`} />
                  </View>
                ) : null}
                {showSetCounter ? (
                  <SetDots total={current.sets} done={state.setIndex} />
                ) : null}
              </View>
            )}

            <Stack gap="md">
              {isRest ? (
                <>
                  <Button
                    size="lg"
                    label={t("session.skipRest")}
                    onPress={() => {
                      void run(() => endRest(state));
                    }}
                  />
                  <Button
                    label={t("session.add15s")}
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
                    label={t("common.done")}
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
                  {inWarmup ? (
                    <Button
                      label={t("session.skipWarmup")}
                      variant="secondary"
                      size="sm"
                      onPress={() => {
                        void run(() => skipWarmup(state));
                      }}
                    />
                  ) : null}
                  <Button
                    label={t("session.skipEllipsis")}
                    variant="tertiary"
                    size="sm"
                    style={styles.skip}
                    haptic={false}
                    onPress={() => {
                      showDialog({
                        title: t("session.skipTitle"),
                        icon: icons.skip,
                        actions: [
                          {
                            label: t("session.skipSet"),
                            variant: "secondary",
                            onPress: () => {
                              void run(() =>
                                completeCurrentSet(state, { skip: true }),
                              );
                            },
                          },
                          {
                            label: t("session.skipExercise"),
                            variant: "destructive",
                            onPress: () => {
                              void run(() => skipExercise(state));
                            },
                          },
                          { label: t("common.cancel"), variant: "tertiary" },
                        ],
                      });
                    }}
                  />
                </>
              )}
              {!isRest ? (
                <Text variant="caption" style={styles.centerText}>
                  {t("session.next", { label: upcomingLabel(state, t) })}
                </Text>
              ) : null}
            </Stack>
          </>
        )}
      </Screen>

      <Sheet visible={listOpen} onDismiss={() => setListOpen(false)}>
        <Text variant="title">{t("session.thisSession")}</Text>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={styles.list}
        >
          <Stack gap="sm">
            <SessionListSection
              title={t("session.warmup")}
              entries={state.exercises
                .map((exercise, index) => ({ exercise, index }))
                .filter(({ exercise }) => exerciseSection(exercise) === "warmup")}
              state={state}
              t={t}
              onJump={(index) => {
                setListOpen(false);
                void run(() => jumpToExercise(state, index));
              }}
            />
            <SessionListSection
              title={t("sessionEdit.exercises")}
              entries={state.exercises
                .map((exercise, index) => ({ exercise, index }))
                .filter(({ exercise }) => exerciseSection(exercise) !== "warmup")}
              state={state}
              t={t}
              onJump={(index) => {
                setListOpen(false);
                void run(() => jumpToExercise(state, index));
              }}
            />
          </Stack>
        </ScrollView>
      </Sheet>
    </>
  );
}

function displayName(name: string | null | undefined, fallback: string) {
  if (!name) return fallback;
  return exerciseDisplayName(name);
}

function SessionListSection(input: {
  title: string;
  entries: { exercise: ActiveSetState["exercises"][number]; index: number }[];
  state: ActiveSetState;
  t: (scope: string, options?: Record<string, unknown>) => string;
  onJump: (index: number) => void;
}) {
  const styles = useThemedStyles(createStyles);
  if (input.entries.length === 0) return null;
  return (
    <Stack gap="xxs">
      <Text variant="eyebrow">{input.title}</Text>
      {input.entries.map(({ exercise, index }) => {
        const done = index < input.state.exerciseIndex;
        const now_ = index === input.state.exerciseIndex;
        const name = displayName(exercise.exercise_name, input.t("common.exercise"));
        return (
          <Pressable
            key={exercise.id}
            accessibilityRole="button"
            disabled={index <= input.state.exerciseIndex}
            onPress={() => {
              showDialog({
                title: input.t("session.skipAheadTitle"),
                message: input.t("session.skipAheadMessage", {
                  name: displayName(
                    exercise.exercise_name,
                    input.t("common.thatExercise"),
                  ),
                }),
                icon: icons.skip,
                iconTone: "warning",
                actions: [
                  {
                    label: input.t("session.skipAhead"),
                    variant: "destructive",
                    onPress: () => input.onJump(index),
                  },
                  { label: input.t("common.cancel"), variant: "tertiary" },
                ],
              });
            }}
            style={[styles.listRow, now_ && styles.listRowActive]}
          >
            <IconWell
              icon={done ? icons.checkmark : now_ ? icons.play : icons.circle}
              tone={now_ ? "accent" : "neutral"}
              size={32}
              round
            />
            <View style={styles.flex}>
              <Text
                numberOfLines={1}
                style={done ? styles.doneText : undefined}
              >
                {name}
              </Text>
              <Text variant="caption" numberOfLines={1}>
                {formatPrescription(exercise)}
              </Text>
            </View>
            {now_ ? (
              <View style={{ alignSelf: "center" as const }}>
                <Pill label={input.t("session.now")} tone="accent" />
              </View>
            ) : null}
            {!done && !now_ ? (
              <Icon name={icons.skip} size={14} tone="muted" />
            ) : null}
          </Pressable>
        );
      })}
    </Stack>
  );
}

function SetDots({ total, done }: { total: number; done: number }) {
  const styles = useThemedStyles(createStyles);
  const t = useT();
  return (
    <View
      style={styles.dots}
      accessibilityLabel={t("session.setA11y", {
        current: done + 1,
        total,
      })}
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

function upcomingLabel(
  state: ActiveSetState,
  t: (scope: string, options?: Record<string, unknown>) => string,
) {
  const current = state.exercises[state.exerciseIndex];
  if (!current) return t("session.finish");
  if (state.setIndex + 1 < current.sets) {
    return t("session.nextSet", {
      name: displayName(current.exercise_name, t("common.thisExercise")),
      set: state.setIndex + 2,
    });
  }
  const next = state.exercises[state.exerciseIndex + 1];
  if (!next) return t("session.finish");
  return displayName(next.exercise_name, t("session.finish"));
}

function createStyles(colors: ColorTokens) {
  return {
  root: {
    justifyContent: "space-between" as const,
  },
  flex: {
    flex: 1,
  },
  topCenter: {
    flex: 1,
    alignItems: "center" as const,
    gap: spacing.xxs,
  },
  loading: {
    paddingTop: spacing.xl,
  },
  danger: {
    color: colors.danger,
  },
  topBar: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
  },
  topActions: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing.xs,
  },
  center: {
    flex: 1,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: spacing.sm,
  },
  centerText: {
    textAlign: "center" as const,
  },
  target: {
    alignItems: "center" as const,
    marginVertical: spacing.xs,
  },
  upNext: {
    alignSelf: "stretch" as const,
    marginTop: spacing.lg,
  },
  upNextDemo: {
    alignSelf: "stretch" as const,
    alignItems: "center" as const,
    paddingVertical: spacing.xxs,
  },
  repsControl: {
    alignItems: "center" as const,
    gap: spacing.xxs,
    marginTop: spacing.xs,
  },
  done: {
    minHeight: 64,
  },
  skip: {
    marginBottom: spacing.xs,
  },
  dots: {
    flexDirection: "row" as const,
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
  list: {
    maxHeight: 480,
  },
  listRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing.sm,
    minHeight: 56,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    borderCurve: "continuous" as const,
  },
  listRowActive: {
    backgroundColor: colors.surfaceRaised,
  },
  doneText: {
    color: colors.textMuted,
  },
};
}