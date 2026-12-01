import { useEffect, useRef, useState } from "react";
import { Alert, AppState, Pressable, ScrollView, StyleSheet } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import * as Haptics from "expo-haptics";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { TextField } from "@/components/text-field";
import { Sheet } from "@/components/sheet";
import { colors, radius, spacing } from "@/theme";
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
        <Text style={styles.danger}>{error}</Text>
        <Button label="Close" onPress={() => router.back()} />
      </Screen>
    );
  }

  if (!state || !current) {
    return (
      <Screen safe>
        <Text>Starting session…</Text>
      </Screen>
    );
  }

  if (state.phase === "review" || reviewOpen) {
    return (
      <Screen safe>
        <Stack gap="md">
          <Text variant="title">Session review</Text>
          <Text variant="bodySecondary">Optional. You can finish without it.</Text>
          <Stack gap="xs">
            <Text variant="label">How did it feel?</Text>
            <Stack horizontal gap="xs">
              {FEELS.map((option) => (
                <Pressable
                  key={option}
                  accessibilityRole="button"
                  accessibilityState={{ selected: feel === option }}
                  onPress={() =>
                    setFeel((value) => (value === option ? "" : option))
                  }
                  style={[styles.chip, feel === option && styles.chipActive]}
                >
                  <Text>{option}</Text>
                </Pressable>
              ))}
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
    elapsedSec == null ? durationTarget : Math.max(0, durationTarget - elapsedSec);
  const durationOver =
    elapsedSec != null && durationTarget > 0 && elapsedSec > durationTarget;

  return (
    <>
      <Screen scroll={false} safe style={styles.root}>
        <Stack horizontal gap="md" style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setListOpen(true)}
            style={styles.topHit}
          >
            <Text variant="label">Session list</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              confirmDiscard(state, () => router.replace("/(app)/(tabs)/home"))
            }
            style={styles.topHit}
          >
            <Text variant="label" style={styles.danger}>
              Discard
            </Text>
          </Pressable>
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
                  {[-2, -1, 1, 2].map((delta) => (
                    <Pressable
                      key={delta}
                      accessibilityRole="button"
                      accessibilityState={{ selected: repsDelta === delta }}
                      onPress={() =>
                        setRepsDelta((currentDelta) =>
                          currentDelta === delta ? 0 : delta,
                        )
                      }
                      style={[
                        styles.chip,
                        repsDelta === delta && styles.chipActive,
                      ]}
                    >
                      <Text>{delta > 0 ? `+${delta}` : delta}</Text>
                    </Pressable>
                  ))}
                </Stack>
              ) : null}
              <Button
                label="Done"
                onPress={() => {
                  void run(async () => {
                    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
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
                  <Text variant={index === state.exerciseIndex ? "body" : "caption"}>
                    {index + 1}. {exercise.exercise_name} · {status}
                  </Text>
                </Pressable>
              );
            })}
          </Stack>
        </ScrollView>
      </Sheet>
    </>
  );
}

function targetLine(
  current: ActiveSetState["exercises"][number],
  repsDelta: number,
) {
  const reps = (current.target_reps ?? 0) + repsDelta;
  return current.load_kg ? `${reps} reps · ${current.load_kg} kg` : `${reps} reps`;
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
  center: {
    flex: 1,
    justifyContent: "center",
  },
  topBar: {
    justifyContent: "space-between",
  },
  topHit: {
    minHeight: spacing.xxxl,
    justifyContent: "center",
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
  chipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.bgMuted,
  },
  // Caps the in-session list so the sheet can scroll instead of growing past the detent.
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
