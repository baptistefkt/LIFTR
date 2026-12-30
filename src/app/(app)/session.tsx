import { useCallback, useEffect, useRef, useState } from "react";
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
import { useAppActive } from "@/hooks/use-app-active";
import { useDeadlineNow } from "@/hooks/use-deadline-now";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { IconWell } from "@/components/icon-well";
import { Pill } from "@/components/pill";
import { SessionHeader } from "@/components/session-header";
import { WarmupStage } from "@/components/warmup-stage";
import { UpNextCard } from "@/components/up-next-card";
import { RestRing } from "@/components/rest-ring";
import { DurationCountdown } from "@/components/duration-countdown";
import { Stepper } from "@/components/stepper";
import { Sheet } from "@/components/sheet";
import {
  EMPTY_REVIEW_DRAFT,
  SessionComplete,
  type ReviewDraft,
} from "@/components/session-complete";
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
import {
  initTimerSounds,
  playCountdownMark,
  releaseTimerAudio,
} from "@/lib/timer-sound";
import {
  dismissDeliveredSessionTimerNotification,
  prepareSessionTimerNotifications,
  syncSessionTimerNotification,
} from "@/lib/session-timer-notifications";
import {
  completeCurrentSet,
  endGetReady,
  endRest,
  exerciseSection,
  extendRest,
  jumpToExercise,
  listWorkoutSetLogs,
  pauseSession,
  resumeBookmark,
  resumeSession,
  returnToExercise,
  skipExercise,
  skipWarmup,
  startSession,
  startWorkingSets,
  type ActiveSetState,
} from "@/domain/session/runtime";
import {
  canResumeBookmark,
  canReturnToExercise,
  completedSetCount,
  firstOpenSetIndex,
  frontierIndex,
  logsForExercise,
  nextOpenSetIndex,
  type SetLogProgress,
} from "@/domain/session/revisit";
import { exerciseDisplayName, warmupCue } from "@/i18n/display";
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
  const [repsDelta, setRepsDelta] = useState(0);
  const [restTotal, setRestTotal] = useState(1);
  const [setLogs, setSetLogs] = useState<SetLogProgress[]>([]);
  const [logsLoaded, setLogsLoaded] = useState(false);
  const [reviewDraft, setReviewDraft] =
    useState<ReviewDraft>(EMPTY_REVIEW_DRAFT);
  const [celebrated, setCelebrated] = useState(false);
  const changeReviewDraft = useCallback((change: Partial<ReviewDraft>) => {
    setReviewDraft((draft) => ({ ...draft, ...change }));
  }, []);
  const markCelebrated = useCallback(() => setCelebrated(true), []);
  const busy = useRef(false);
  const restEnding = useRef(false);
  /** `workStartedAt` of the timed set already being auto-completed. */
  const durationEnding = useRef<number | null>(null);
  const lastRestEnd = useRef<number | null>(null);
  const announcedWarmupDone = useRef(false);
  const appActive = useAppActive();
  const stateRef = useRef(state);
  const runRef = useRef<(action: () => Promise<ActiveSetState>) => Promise<void>>(
    async () => {},
  );

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const keepScreenOn =
    appActive &&
    state != null &&
    state.pausedAt == null &&
    state.phase !== "review" &&
    state.phase !== "done";

  useEffect(() => {
    void initTimerSounds();
    return () => {
      deactivateKeepAwake("liftr-session");
      void releaseTimerAudio();
    };
  }, []);

  useEffect(() => {
    if (!keepScreenOn) {
      deactivateKeepAwake("liftr-session");
      return;
    }
    // Browsers may refuse the wake lock; the session works without it.
    activateKeepAwakeAsync("liftr-session").catch(() => {});
  }, [keepScreenOn]);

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

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") {
        void dismissDeliveredSessionTimerNotification();
      } else {
        void releaseTimerAudio();
      }
    });
    return () => {
      subscription.remove();
    };
  }, []);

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
    if (
      !state ||
      (state.phase !== "rest" && state.phase !== "get_ready") ||
      state.restEndsAt == null
    ) {
      restEnding.current = false;
      lastRestEnd.current = null;
      return;
    }
    if (state.pausedAt != null) return;

    const finishIfDue = () => {
      const currentState = stateRef.current;
      if (
        !currentState ||
        currentState.pausedAt != null ||
        (currentState.phase !== "rest" && currentState.phase !== "get_ready") ||
        currentState.restEndsAt == null ||
        Date.now() < currentState.restEndsAt ||
        restEnding.current
      ) {
        return;
      }
      restEnding.current = true;
      const finish =
        currentState.phase === "get_ready" ? endGetReady : endRest;
      void finish(currentState).then(setState);
    };

    const delay = Math.max(0, state.restEndsAt - Date.now());
    const timeoutId = setTimeout(finishIfDue, delay);
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") finishIfDue();
    });
    return () => {
      clearTimeout(timeoutId);
      subscription.remove();
    };
  }, [state]);

  useEffect(() => {
    if (state?.phase === "warmup_done") {
      if (announcedWarmupDone.current) return;
      announcedWarmupDone.current = true;
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      playCountdownMark(0);
      return;
    }
    announcedWarmupDone.current = false;
  }, [state?.phase]);

  // Duration sets finish at 0 — no overtime; advance to rest / next set.
  useEffect(() => {
    if (
      !state ||
      state.phase !== "work" ||
      state.pausedAt != null ||
      state.workStartedAt == null
    ) {
      return;
    }
    const exercise = state.exercises[state.exerciseIndex];
    if (exercise?.tracking_mode !== "duration") return;
    const targetSec = exercise.target_duration_sec ?? 0;
    if (targetSec <= 0) return;
    const endsAt = state.workStartedAt + targetSec * 1000;
    const startedAt = state.workStartedAt;

    const finishIfDue = () => {
      const currentState = stateRef.current;
      if (
        !currentState ||
        currentState.phase !== "work" ||
        currentState.pausedAt != null ||
        currentState.workStartedAt !== startedAt ||
        Date.now() < endsAt ||
        durationEnding.current === startedAt
      ) {
        return;
      }
      durationEnding.current = startedAt;
      void runRef.current(async () => {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        return completeCurrentSet(currentState, {
          actualDurationSec: targetSec,
        });
      });
    };

    const delay = Math.max(0, endsAt - Date.now());
    const timeoutId = setTimeout(finishIfDue, delay);
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") finishIfDue();
    });
    return () => {
      clearTimeout(timeoutId);
      subscription.remove();
    };
  }, [state]);

  // Track the full rest length (including +15s extensions) for the ring.
  const phase = state?.phase;
  const restEndsAt = state?.restEndsAt;
  useEffect(() => {
    if ((phase !== "rest" && phase !== "get_ready") || restEndsAt == null) {
      return;
    }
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
      setReviewOpen(next.phase === "review");
      setState(next);
      setRepsDelta(0);
      void reloadSetLogs(next.workoutLogId);
    } finally {
      busy.current = false;
    }
  }
  useEffect(() => {
    runRef.current = run;
  });

  const current = state?.exercises[state.exerciseIndex];
  const durationTargetSec = current?.target_duration_sec ?? 0;
  const countdownEndsAt =
    state?.pausedAt != null
      ? null
      : (state?.phase === "rest" || state?.phase === "get_ready") &&
          state.restEndsAt != null
        ? state.restEndsAt
        : state?.phase === "work" &&
            current?.tracking_mode === "duration" &&
            state.workStartedAt != null &&
            durationTargetSec > 0
          ? state.workStartedAt + durationTargetSec * 1000
          : null;

  useCountdownBeeps(countdownEndsAt, countdownEndsAt != null);

  const timerSyncKey = state
    ? [
        state.pausedAt ?? "",
        state.phase,
        state.restEndsAt ?? "",
        state.workStartedAt ?? "",
        state.exerciseIndex,
        state.exercises[state.exerciseIndex]?.tracking_mode ?? "",
        state.exercises[state.exerciseIndex]?.target_duration_sec ?? "",
      ].join("|")
    : "";

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await prepareSessionTimerNotifications();
      if (!cancelled) await syncSessionTimerNotification(stateRef.current);
    })();
    return () => {
      cancelled = true;
    };
  }, [timerSyncKey]);

  const reloadSetLogs = useCallback(async (workoutLogId: string) => {
    const rows = await listWorkoutSetLogs(workoutLogId);
    setSetLogs(rows);
    setLogsLoaded(true);
  }, []);

  const workoutLogId = state?.workoutLogId ?? null;
  useEffect(() => {
    if (!workoutLogId) return;
    let cancelled = false;
    void listWorkoutSetLogs(workoutLogId).then((rows) => {
      if (!cancelled) {
        setSetLogs(rows);
        setLogsLoaded(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [workoutLogId]);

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

  const sessionList = (
    <Sheet visible={listOpen} onDismiss={() => setListOpen(false)}>
      <Text variant="title">{t("session.thisSession")}</Text>
      {state.returnTo?.phase === "review" ? (
        <Button
          label={t("session.backToReview")}
          variant="secondary"
          onPress={() => {
            setListOpen(false);
            void run(() => resumeBookmark(state));
          }}
        />
      ) : null}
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
            logs={setLogs}
            logsLoaded={logsLoaded}
            t={t}
            onJump={(index) => {
              setListOpen(false);
              void run(() => jumpToExercise(state, index));
            }}
            onReturn={(index) => {
              setListOpen(false);
              void run(() => returnToExercise(state, index));
            }}
            onResume={() => {
              setListOpen(false);
              void run(() => resumeBookmark(state));
            }}
          />
          <SessionListSection
            title={t("sessionEdit.exercises")}
            entries={state.exercises
              .map((exercise, index) => ({ exercise, index }))
              .filter(({ exercise }) => exerciseSection(exercise) !== "warmup")}
            state={state}
            logs={setLogs}
            logsLoaded={logsLoaded}
            t={t}
            onJump={(index) => {
              setListOpen(false);
              void run(() => jumpToExercise(state, index));
            }}
            onReturn={(index) => {
              setListOpen(false);
              void run(() => returnToExercise(state, index));
            }}
            onResume={() => {
              setListOpen(false);
              void run(() => resumeBookmark(state));
            }}
          />
        </Stack>
      </ScrollView>
    </Sheet>
  );

  if (state.phase === "review" || reviewOpen) {
    const hasUnfinished =
      logsLoaded &&
      state.exercises.some((_, index) =>
        canReturnToExercise(state, index, setLogs),
      );
    return (
      <>
        <SessionComplete
          state={state}
          clock={state.finishedAt ?? state.startedAt}
          draft={reviewDraft}
          onDraftChange={changeReviewDraft}
          celebrated={celebrated}
          onCelebrated={markCelebrated}
          onOpenList={hasUnfinished ? () => setListOpen(true) : undefined}
        />
        {sessionList}
      </>
    );
  }

  const paused = state.pausedAt != null;
  const isGetReady = state.phase === "get_ready";
  const isWarmupDone = state.phase === "warmup_done";
  const isRest = state.phase === "rest" || isGetReady;
  const isDuration = current.tracking_mode === "duration";
  const isWarmup = !isWarmupDone && exerciseSection(current) === "warmup";
  const block = state.exercises.filter(
    (exercise) =>
      (exerciseSection(exercise) === "warmup") ===
      (isWarmup || isWarmupDone),
  );
  const blockPosition = {
    current: Math.max(1, block.indexOf(current) + 1),
    total: block.length,
  };
  const showSetCounter = current.sets > 1;
  const durationTarget = current.target_duration_sec ?? 0;
  const plannedReps = current.target_reps ?? 0;
  const reps = Math.max(0, plannedReps + repsDelta);
  const currentName = displayName(current.exercise_name, t("common.exercise"));
  const demoSource = exerciseMediaSource(current.exercise_name);
  const completeSet = () =>
    void run(async () => {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      return completeCurrentSet(state, {
        repsDelta,
        actualDurationSec: isDuration
          ? Math.max(
              0,
              Math.floor(
                ((state.pausedAt ?? Date.now()) -
                  (state.workStartedAt ?? Date.now())) /
                  1000,
              ),
            )
          : undefined,
      });
    });

  return (
    <>
      <Screen scroll={false} safe style={styles.root}>
        <SessionLiveHeader
          state={state}
          logs={setLogs}
          title={
            isWarmupDone
              ? undefined
              : isWarmup
                ? t("session.warmup")
                : t("session.exerciseOf", blockPosition)
          }
          progressTone={isWarmup || isWarmupDone ? "neutral" : "accent"}
          position={
            isWarmup ? t("session.moveOf", blockPosition) : undefined
          }
          liveWarmup={isWarmup}
          onList={() => setListOpen(true)}
          onPause={
            isWarmupDone || paused
              ? undefined
              : () => {
                  void run(() => pauseSession(state));
                }
          }
          onLeave={() =>
            confirmLeaveSession(state, () =>
              router.replace("/(app)/(tabs)/home"),
            )
          }
        />

        {paused ? (
          <>
            <View style={styles.center}>
              <IconWell icon={icons.pause} tone="accent" size={56} round />
              <Text variant="eyebrow">{t("session.paused")}</Text>
              <Text variant="display" tabular>
                {formatDuration((state.pausedAt ?? state.startedAt) - state.startedAt)}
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
        ) : isWarmupDone ? (
          <>
            <View style={styles.center}>
              <IconWell icon={icons.checkmark} tone="accent" size={72} round />
              <Text variant="headline" style={styles.centerText}>
                {t("session.warmupComplete")}
              </Text>
              <Text variant="bodySecondary" style={styles.centerText}>
                {t("session.warmupCompleteBody")}
              </Text>
              <UpNextCard
                mediaName={current.exercise_name}
                title={currentName}
                detail={formatPrescription(current)}
              />
            </View>
            <Button
              size="lg"
              label={t("session.startWorkingSets")}
              icon={icons.play}
              style={styles.done}
              onPress={() => {
                void run(() => startWorkingSets(state));
              }}
            />
          </>
        ) : isWarmup ? (
          <>
            {isRest ? (
              <View style={styles.center}>
                {state.restEndsAt != null ? (
                  <RestRing
                    endsAt={state.restEndsAt}
                    totalSec={restTotal}
                    paused={paused}
                    pausedAt={state.pausedAt}
                    label={isGetReady ? t("session.getReady") : undefined}
                  />
                ) : null}
                <UpNextCard
                  mediaName={current.exercise_name}
                  title={currentName}
                  detail={formatTarget(current)}
                />
              </View>
            ) : (
              <WarmupStage
                name={currentName}
                cue={warmupCue(current.exercise_name ?? "")}
                workStartedAt={state.workStartedAt}
                targetSec={durationTarget}
                pausedAt={state.pausedAt}
                demo={demoSource}
              />
            )}
            <Stack gap="xs">
              <Button
                size="lg"
                label={isRest ? t("session.startNow") : t("common.done")}
                icon={isRest ? icons.play : icons.checkmark}
                style={styles.done}
                onPress={() => {
                  if (!isRest) return completeSet();
                  void run(() =>
                    isGetReady ? endGetReady(state) : endRest(state),
                  );
                }}
              />
              <View style={styles.actionRow}>
                {isGetReady ? null : (
                  <Button
                    label={
                      isRest ? t("session.add15s") : t("session.skipMove")
                    }
                    variant="tertiary"
                    onPress={() => {
                      void run(() =>
                        isRest ? extendRest(state, 15) : skipExercise(state),
                      );
                    }}
                  />
                )}
                <Button
                  label={t("session.skipWarmup")}
                  variant="tertiary"
                  onPress={() => {
                    void run(() => skipWarmup(state));
                  }}
                />
              </View>
              {/* Kept while waiting so the layout does not shift. */}
              <Text variant="caption" style={styles.centerText}>
                {isRest
                  ? " "
                  : t("session.next", {
                      label: upcomingLabel(state, setLogs, t),
                    })}
              </Text>
            </Stack>
          </>
        ) : (
          <>
            {isRest ? (
              <View style={styles.center}>
                {state.restEndsAt != null ? (
                  <RestRing
                    endsAt={state.restEndsAt}
                    totalSec={restTotal}
                    paused={paused}
                    pausedAt={state.pausedAt}
                  />
                ) : null}
                <UpNextCard
                  mediaName={current.exercise_name}
                  title={currentName}
                  detail={`${t("session.setOf", {
                    current: state.setIndex + 1,
                    total: current.sets,
                  })} · ${formatTarget(current)}`}
                />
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
                  <DurationCountdown
                    workStartedAt={state.workStartedAt}
                    targetSec={durationTarget}
                    pausedAt={state.pausedAt}
                  />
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
                  <SetDots
                    current={state.setIndex}
                    done={setsDone(state, setLogs)}
                  />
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
                    onPress={completeSet}
                  />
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
                  {t("session.next", {
                    label: upcomingLabel(state, setLogs, t),
                  })}
                </Text>
              ) : null}
            </Stack>
          </>
        )}
      </Screen>

      {sessionList}
    </>
  );
}

function SessionLiveHeader({
  state,
  logs,
  title,
  progressTone,
  position,
  liveWarmup,
  onList,
  onPause,
  onLeave,
}: {
  state: ActiveSetState;
  logs: SetLogProgress[];
  title?: string;
  progressTone: "accent" | "neutral";
  position?: string;
  liveWarmup: boolean;
  onList: () => void;
  onPause?: () => void;
  onLeave: () => void;
}) {
  const t = useT();
  const warmupEndsAt =
    liveWarmup && state.phase === "work" && state.workStartedAt != null
      ? state.workStartedAt +
        (state.exercises[state.exerciseIndex]?.target_duration_sec ?? 0) * 1000
      : liveWarmup &&
          (state.phase === "rest" || state.phase === "get_ready") &&
          state.restEndsAt != null
        ? state.restEndsAt
        : null;
  const now = useDeadlineNow(
    liveWarmup && state.pausedAt == null,
    state.pausedAt,
    warmupEndsAt,
  );
  const clock = state.pausedAt ?? now;
  const warmupLeftSec = liveWarmup ? warmupSecondsLeft(state, clock) : null;

  return (
    <SessionHeader
      title={title}
      progress={progressSegments(state, clock, logs)}
      progressTone={progressTone}
      position={position}
      detail={
        liveWarmup && warmupLeftSec != null
          ? t("session.warmupTimeLeft", {
              time: formatClock(warmupLeftSec),
            })
          : undefined
      }
      onList={onList}
      onPause={onPause}
      onLeave={onLeave}
    />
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
  logs: SetLogProgress[];
  logsLoaded: boolean;
  t: (scope: string, options?: Record<string, unknown>) => string;
  onJump: (index: number) => void;
  onReturn: (index: number) => void;
  onResume: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  if (input.entries.length === 0) return null;
  const reviewing = input.state.phase === "review";
  const frontier = frontierIndex(input.state);
  return (
    <Stack gap="xxs">
      <Text variant="eyebrow">{input.title}</Text>
      {input.entries.map(({ exercise, index }) => {
        const logs = logsForExercise(input.logs, exercise.id);
        const complete =
          firstOpenSetIndex(exercise.sets, logs) == null && logs.length > 0;
        const now_ = !reviewing && index === input.state.exerciseIndex;
        const canReturn =
          input.logsLoaded &&
          canReturnToExercise(input.state, index, input.logs);
        const canResume = canResumeBookmark(input.state, index);
        const canSkipAhead = index > frontier;
        const unfinished = canReturn;
        const name = displayName(exercise.exercise_name, input.t("common.exercise"));
        const revisitName = displayName(
          input.state.exercises[input.state.exerciseIndex]?.exercise_name,
          input.t("common.exercise"),
        );
        return (
          <Pressable
            key={exercise.id}
            accessibilityRole="button"
            disabled={!canReturn && !canResume && !canSkipAhead}
            onPress={() => {
              if (canReturn) {
                showDialog({
                  title: input.t("session.returnTitle", { name }),
                  message: input.t("session.returnMessage"),
                  icon: icons.undo,
                  actions: [
                    {
                      label: input.t("session.returnTo"),
                      variant: "primary",
                      onPress: () => input.onReturn(index),
                    },
                    { label: input.t("common.cancel"), variant: "tertiary" },
                  ],
                });
                return;
              }
              if (canResume) {
                showDialog({
                  title: input.t("session.resumeTitle"),
                  message: input.t("session.resumeMessage", { name: revisitName }),
                  icon: icons.play,
                  actions: [
                    {
                      label: input.t("session.resumeBookmark"),
                      variant: "primary",
                      onPress: input.onResume,
                    },
                    { label: input.t("common.cancel"), variant: "tertiary" },
                  ],
                });
                return;
              }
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
            style={[styles.listRow, (now_ || canResume) && styles.listRowActive]}
          >
            <IconWell
              icon={
                complete
                  ? icons.checkmark
                  : now_
                    ? icons.play
                    : unfinished
                      ? icons.undo
                      : icons.circle
              }
              tone={now_ || canResume ? "accent" : "neutral"}
              size={32}
              round
            />
            <View style={styles.flex}>
              <Text
                numberOfLines={1}
                style={complete ? styles.doneText : undefined}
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
            {canResume ? (
              <View style={{ alignSelf: "center" as const }}>
                <Pill label={input.t("session.resumeBookmark")} tone="accent" />
              </View>
            ) : null}
            {unfinished && !now_ ? (
              <View style={{ alignSelf: "center" as const }}>
                <Pill label={input.t("session.unfinished")} tone="warning" />
              </View>
            ) : null}
            {canSkipAhead ? (
              <Icon name={icons.skip} size={14} tone="muted" />
            ) : null}
          </Pressable>
        );
      })}
    </Stack>
  );
}

/**
 * Which sets of the current exercise show as done. On a revisit, later sets may
 * already be completed, so position alone is not enough.
 */
function setsDone(state: ActiveSetState, logs: SetLogProgress[]) {
  const current = state.exercises[state.exerciseIndex]!;
  const mine = logsForExercise(logs, current.id);
  return Array.from({ length: current.sets }, (_, index) =>
    state.returnTo
      ? mine.some(
          (row) => row.set_number === index + 1 && row.status === "completed",
        )
      : index < state.setIndex,
  );
}

function SetDots({ current, done }: { current: number; done: boolean[] }) {
  const styles = useThemedStyles(createStyles);
  const t = useT();
  return (
    <View
      style={styles.dots}
      accessibilityLabel={t("session.setA11y", {
        current: current + 1,
        total: done.length,
      })}
    >
      {done.map((isDone, index) => (
        <View
          key={index}
          style={[
            styles.dot,
            isDone && styles.dotDone,
            index === current && styles.dotCurrent,
          ]}
        />
      ))}
    </View>
  );
}

/**
 * One segment per move or exercise in the block being done: the warm-up and
 * the working sets each get their own bar.
 */
function progressSegments(
  state: ActiveSetState,
  clock: number,
  logs: SetLogProgress[],
) {
  const current = state.exercises[state.exerciseIndex]!;
  const inWarmup =
    state.phase === "warmup_done" || exerciseSection(current) === "warmup";
  return state.exercises.flatMap((exercise, index) => {
    if ((exerciseSection(exercise) === "warmup") !== inWarmup) return [];
    if (state.phase === "review") return [1];
    const completed = completedSetCount(logs, exercise.id);
    if (index !== state.exerciseIndex) {
      return [exercise.sets > 0 ? Math.min(1, completed / exercise.sets) : 0];
    }
    if (!inWarmup) {
      const done = state.returnTo ? completed : state.setIndex;
      return [exercise.sets > 0 ? done / exercise.sets : 0];
    }
    // A warm-up move is one timed set, so its segment fills as time passes.
    const target = exercise.target_duration_sec ?? 0;
    if (state.phase !== "work" || state.workStartedAt == null || !target) {
      return [completed > 0 ? 1 : 0];
    }
    return [Math.min(1, (clock - state.workStartedAt) / (target * 1000))];
  });
}

function formatClock(totalSec: number) {
  const minutes = Math.floor(totalSec / 60);
  const seconds = totalSec % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function warmupSecondsLeft(state: ActiveSetState, clock: number) {
  const warmup = state.exercises.filter(
    (exercise) => exerciseSection(exercise) === "warmup",
  );
  if (warmup.length === 0) return null;
  if (state.phase === "warmup_done" || state.exerciseIndex >= warmup.length) {
    return 0;
  }
  let left = 0;
  if (state.phase === "get_ready" && state.restEndsAt != null) {
    left += Math.max(0, Math.ceil((state.restEndsAt - clock) / 1000));
  }
  for (let index = state.exerciseIndex; index < warmup.length; index += 1) {
    const move = warmup[index]!;
    if (index === state.exerciseIndex && state.phase === "work") {
      const target = move.target_duration_sec ?? 0;
      const elapsed =
        state.workStartedAt != null
          ? Math.max(0, Math.floor((clock - state.workStartedAt) / 1000))
          : 0;
      left += Math.max(0, target - elapsed);
    } else if (index === state.exerciseIndex && state.phase === "rest") {
      // Rest is between moves; the current index is already the next move.
      if (state.restEndsAt != null) {
        left += Math.max(0, Math.ceil((state.restEndsAt - clock) / 1000));
      }
      left += move.target_duration_sec ?? 0;
    } else {
      left += move.target_duration_sec ?? 0;
    }
    if (index < warmup.length - 1) left += move.rest_sec;
  }
  return left;
}

function upcomingLabel(
  state: ActiveSetState,
  logs: SetLogProgress[],
  t: (scope: string, options?: Record<string, unknown>) => string,
) {
  const current = state.exercises[state.exerciseIndex];
  if (!current) return t("session.finish");
  const nextSet = state.returnTo
    ? nextOpenSetIndex(
        current.sets,
        logsForExercise(logs, current.id),
        state.setIndex,
      )
    : state.setIndex + 1 < current.sets
      ? state.setIndex + 1
      : null;
  if (nextSet != null) {
    return t("session.nextSet", {
      name: displayName(current.exercise_name, t("common.thisExercise")),
      set: nextSet + 1,
    });
  }
  if (state.returnTo) {
    if (state.returnTo.phase === "review") return t("session.backToReview");
    const resume = state.exercises[state.returnTo.exerciseIndex];
    return displayName(resume?.exercise_name, t("session.finish"));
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
  loading: {
    paddingTop: spacing.xl,
  },
  danger: {
    color: colors.danger,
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
  actionRow: {
    flexDirection: "row" as const,
    justifyContent: "center" as const,
    gap: spacing.md,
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