import { useEffect, useRef, useState } from "react";
import {
  Alert,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import * as Haptics from "expo-haptics";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { TextField } from "@/components/text-field";
import { Sheet } from "@/components/sheet";
import { Icon, icons } from "@/components/icon";
import { Skeleton } from "@/components/skeleton";
import { colors, radius, spacing, typography } from "@/theme";
import { loadActiveSession } from "@/db/repositories";
import { confirmDiscard } from "@/lib/confirm-discard";
import {
  completeCurrentSet,
  endRest,
  extendRest,
  finishSession,
  jumpToExercise,
  skipExercise,
  startSession,
  type ActiveSetState,
} from "@/domain/session/runtime";

const FEELS = ["Easy", "Solid", "Hard"] as const;

export default function SessionScreen() {
  const params = useLocalSearchParams<{
    sessionId?: string;
    programId?: string;
  }>();
  const [state, setState] = useState<ActiveSetState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [feel, setFeel] = useState("");
  const [comment, setComment] = useState("");
  const [skipReason, setSkipReason] = useState("");
  const [pain, setPain] = useState(false);
  const [painExerciseId, setPainExerciseId] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const [repsDelta, setRepsDelta] = useState(0);
  const busy = useRef(false);
  const restEnding = useRef(false);

  useEffect(() => {
    activateKeepAwakeAsync("liftr-session");
    return () => {
      deactivateKeepAwake("liftr-session");
    };
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") setNow(Date.now());
    });
    return () => {
      clearInterval(id);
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
      return;
    }
    if (now < state.restEndsAt || restEnding.current) return;
    restEnding.current = true;
    void endRest(state).then(setState);
  }, [now, state]);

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
  const elapsedSec =
    state?.workStartedAt != null
      ? Math.max(0, Math.floor((now - state.workStartedAt) / 1000))
      : null;
  const restRemaining =
    state?.restEndsAt != null
      ? Math.max(0, Math.ceil((state.restEndsAt - now) / 1000))
      : 0;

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
          <Skeleton height={24} width="50%" />
        </Stack>
      </Screen>
    );
  }

  if (state.phase === "review" || reviewOpen) {
    return (
      <Screen safe>
        <Stack gap="md">
          <Text variant="title">Session review</Text>
          <Text variant="bodySecondary">
            Optional. You can finish without it.
          </Text>
          <Stack gap="xs">
            <Text variant="label">How did it feel?</Text>
            <Stack horizontal gap="xs">
              {FEELS.map((option) => {
                const selected = feel === option;
                return (
                  <Pressable
                    key={option}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() =>
                      setFeel((value) => (value === option ? "" : option))
                    }
                    style={[styles.chip, selected && styles.chipFilled]}
                  >
                    <Text style={selected ? styles.chipFilledText : undefined}>
                      {option}
                    </Text>
                  </Pressable>
                );
              })}
            </Stack>
          </Stack>
          <TextField
            label="Comment"
            value={comment}
            onChangeText={setComment}
          />
          <Button
            label={pain ? "Pain flagged" : "Flag pain"}
            variant={pain ? "danger" : "secondary"}
            onPress={() => {
              setPain((value) => !value);
              setReviewError(null);
            }}
          />
          {pain ? (
            <Stack gap="xs">
              <Text variant="label">Which exercise?</Text>
              {state.exercises.map((exercise) => {
                const selected = painExerciseId === exercise.exercise_id;
                return (
                  <Pressable
                    key={exercise.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setPainExerciseId(exercise.exercise_id)}
                    style={[styles.choice, selected && styles.choiceSelected]}
                  >
                    <Text>{exercise.exercise_name}</Text>
                  </Pressable>
                );
              })}
            </Stack>
          ) : null}
          {state.hadSkip ? (
            <TextField
              label="Why did you skip?"
              value={skipReason}
              onChangeText={setSkipReason}
            />
          ) : null}
          {reviewError ? <Text style={styles.danger}>{reviewError}</Text> : null}
          <Button
            label="Save & finish"
            onPress={async () => {
              if (pain && !painExerciseId) {
                setReviewError("Choose the exercise that hurt.");
                return;
              }
              await finishSession(state, {
                feel: feel || undefined,
                comment: comment || undefined,
                pain,
                painExerciseId: pain ? (painExerciseId ?? undefined) : undefined,
                skipReason: skipReason || undefined,
              });
              router.replace("/(app)/(tabs)/home");
            }}
          />
          <Button
            label="Skip review"
            variant="ghost"
            onPress={async () => {
              await finishSession(state);
              router.replace("/(app)/(tabs)/home");
            }}
          />
        </Stack>
      </Screen>
    );
  }

  const durationTarget = current.target_duration_sec ?? 0;
  const durationRemaining =
    elapsedSec == null
      ? durationTarget
      : Math.max(0, durationTarget - elapsedSec);
  const durationOver =
    elapsedSec != null && durationTarget > 0 && elapsedSec > durationTarget;
  const progress = sessionProgress(state);
  const restTotal = current.rest_sec > 0 ? current.rest_sec : 1;
  const restProgress =
    state.phase === "rest"
      ? Math.min(1, Math.max(0, 1 - restRemaining / restTotal))
      : 0;

  return (
    <>
      <Screen scroll={false} safe style={styles.root}>
        <Stack gap="sm">
          <Stack horizontal gap="md" style={styles.topBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Session list"
              onPress={() => setListOpen(true)}
              style={styles.topHit}
            >
              <Icon name={icons.list} size={22} color={colors.text} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Discard session"
              onPress={() =>
                confirmDiscard(state, () =>
                  router.replace("/(app)/(tabs)/home"),
                )
              }
              style={styles.topHit}
            >
              <Icon name={icons.close} size={22} color={colors.danger} />
            </Pressable>
          </Stack>
          <View style={styles.progressTrack}>
            <View
              style={[styles.progressFill, { width: `${progress * 100}%` }]}
            />
          </View>
        </Stack>

        <Stack gap="xs" style={styles.center}>
          <Text variant="caption">
            Set {state.setIndex + 1} / {current.sets}
          </Text>
          <Text variant="hero" numberOfLines={2}>
            {current.exercise_name}
          </Text>
          {state.phase === "rest" ? (
            <>
              <Text variant="caption">Rest</Text>
              <Text variant="hero">{restRemaining}s</Text>
              <View style={styles.restTrack}>
                <View
                  style={[
                    styles.restFill,
                    { width: `${restProgress * 100}%` },
                  ]}
                />
              </View>
            </>
          ) : current.tracking_mode === "duration" ? (
            <>
              <Text variant="hero">
                {durationOver
                  ? `+${(elapsedSec ?? 0) - durationTarget}s`
                  : `${durationRemaining}s`}
              </Text>
              <Text variant="caption">
                {durationOver ? "Over target" : "Remaining"}
                {current.load_kg ? ` · ${current.load_kg} kg` : ""}
              </Text>
            </>
          ) : (
            <Text variant="title">{targetLine(current, repsDelta)}</Text>
          )}
        </Stack>

        <Stack gap="sm">
          {state.phase === "rest" ? (
            <>
              <Button
                label="Skip rest"
                onPress={() => {
                  void run(() => endRest(state));
                }}
              />
              <Button
                label="+30s rest"
                variant="secondary"
                onPress={() => {
                  void run(() => extendRest(state, 30));
                }}
              />
            </>
          ) : (
            <>
              <Stack horizontal gap="xs">
                <Button
                  style={styles.flex}
                  size="compact"
                  label="Skip set"
                  variant="ghost"
                  onPress={() => {
                    void run(() => completeCurrentSet(state, { skip: true }));
                  }}
                />
                <Button
                  style={styles.flex}
                  size="compact"
                  label="Skip exercise"
                  variant="ghost"
                  onPress={() => {
                    Alert.alert(
                      "Skip this exercise?",
                      "Remaining sets are marked skipped.",
                      [
                        { text: "Cancel", style: "cancel" },
                        {
                          text: "Skip exercise",
                          style: "destructive",
                          onPress: () => {
                            void run(() => skipExercise(state));
                          },
                        },
                      ],
                    );
                  }}
                />
              </Stack>
              {current.tracking_mode === "reps" ? (
                <Stack horizontal gap="xs">
                  {[-2, -1, 1, 2].map((delta) => {
                    const selected = repsDelta === delta;
                    return (
                      <Pressable
                        key={delta}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() =>
                          setRepsDelta((currentDelta) =>
                            currentDelta === delta ? 0 : delta,
                          )
                        }
                        style={[styles.chip, selected && styles.chipFilled]}
                      >
                        <Text
                          style={selected ? styles.chipFilledText : undefined}
                        >
                          {delta > 0 ? `+${delta}` : delta}
                        </Text>
                      </Pressable>
                    );
                  })}
                </Stack>
              ) : null}
              <Button
                label="Done"
                onPress={() => {
                  void run(async () => {
                    await Haptics.impactAsync(
                      Haptics.ImpactFeedbackStyle.Medium,
                    );
                    return completeCurrentSet(state, {
                      repsDelta,
                      actualDurationSec:
                        current.tracking_mode === "duration"
                          ? (elapsedSec ?? current.target_duration_sec ?? 0)
                          : undefined,
                    });
                  });
                }}
              />
            </>
          )}
          <Text variant="caption">Up next: {upcomingLabel(state)}</Text>
        </Stack>
      </Screen>

      <Sheet visible={listOpen} onDismiss={() => setListOpen(false)}>
        <Text variant="title">Session</Text>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={styles.list}
        >
          <Stack gap="xs">
            {state.exercises.map((exercise, index) => {
              const status =
                index < state.exerciseIndex
                  ? "Done"
                  : index === state.exerciseIndex
                    ? "Now"
                    : "Later";
              return (
                <Pressable
                  key={exercise.id}
                  accessibilityRole="button"
                  disabled={index <= state.exerciseIndex}
                  onPress={() => {
                    Alert.alert(
                      "Skip ahead?",
                      `Remaining sets before ${exercise.exercise_name ?? "that exercise"} will be marked skipped.`,
                      [
                        { text: "Cancel", style: "cancel" },
                        {
                          text: "Skip ahead",
                          style: "destructive",
                          onPress: () => {
                            setListOpen(false);
                            void run(() => jumpToExercise(state, index));
                          },
                        },
                      ],
                    );
                  }}
                  style={styles.choice}
                >
                  <Stack horizontal gap="sm">
                    <Icon
                      name={
                        index < state.exerciseIndex
                          ? icons.completed
                          : index === state.exerciseIndex
                            ? icons.inProgress
                            : icons.list
                      }
                      size={16}
                      color={
                        index === state.exerciseIndex
                          ? colors.primary
                          : colors.textMuted
                      }
                    />
                    <Text
                      variant={
                        index === state.exerciseIndex ? "body" : "caption"
                      }
                    >
                      {index + 1}. {exercise.exercise_name} · {status}
                    </Text>
                  </Stack>
                </Pressable>
              );
            })}
          </Stack>
        </ScrollView>
      </Sheet>
    </>
  );
}

function sessionProgress(state: ActiveSetState) {
  const total = state.exercises.reduce((sum, exercise) => sum + exercise.sets, 0);
  if (total <= 0) return 0;
  let done = 0;
  for (let i = 0; i < state.exerciseIndex; i++) {
    done += state.exercises[i]?.sets ?? 0;
  }
  done += state.setIndex;
  return Math.min(1, done / total);
}

function targetLine(
  current: ActiveSetState["exercises"][number],
  repsDelta: number,
) {
  const reps = (current.target_reps ?? 0) + repsDelta;
  return current.load_kg
    ? `${reps} reps · ${current.load_kg} kg`
    : `${reps} reps`;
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
  loading: {
    paddingTop: spacing.xl,
  },
  center: {
    flex: 1,
    justifyContent: "center",
  },
  topBar: {
    justifyContent: "space-between",
  },
  topHit: {
    minWidth: spacing.xxxl,
    minHeight: spacing.xxxl,
    alignItems: "center",
    justifyContent: "center",
  },
  progressTrack: {
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.bgMuted,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: radius.full,
  },
  restTrack: {
    alignSelf: "stretch",
    height: 6,
    marginTop: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.bgMuted,
    overflow: "hidden",
  },
  restFill: {
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: radius.full,
  },
  flex: {
    flex: 1,
  },
  danger: {
    color: colors.danger,
  },
  chip: {
    flex: 1,
    minHeight: spacing.xxxl,
    borderRadius: radius.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bgElevated,
  },
  chipFilled: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  chipFilledText: {
    color: colors.primaryText,
    fontWeight: typography.weight.semibold,
  },
  list: {
    maxHeight: 420,
  },
  choice: {
    minHeight: spacing.xxxl,
    justifyContent: "center",
    paddingVertical: spacing.xs,
  },
  choiceSelected: {
    borderRadius: radius.md,
    borderCurve: "continuous",
    backgroundColor: colors.bgMuted,
    paddingHorizontal: spacing.sm,
  },
});
