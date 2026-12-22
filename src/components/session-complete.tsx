import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ElementRef,
} from "react";
import {
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { router } from "expo-router";
import { Screen } from "@/components/screen";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { IconWell } from "@/components/icon-well";
import { Card } from "@/components/card";
import { Chip } from "@/components/chip";
import { Pill } from "@/components/pill";
import { SegmentedControl } from "@/components/segmented-control";
import { ThemedSwitch } from "@/components/themed-switch";
import { StatSummary } from "@/components/stat-summary";
import { TextField } from "@/components/text-field";
import { FadeIn } from "@/components/fade-in";
import { RecommendationList } from "@/components/recommendation-list";
import { SessionRecapCard } from "@/components/session-recap";
import { getSessionRecap, type SessionRecap } from "@/db/progress";
import { badgeTitle } from "@/domain/gamification/format";
import { showToast } from "@/lib/toast";
import { icons } from "@/components/icon";
import * as Haptics from "@/lib/haptics";
import { formatDuration } from "@/lib/format";
import { exerciseDisplayName } from "@/i18n/display";
import { scheduleAnalysisReadyNotification } from "@/lib/session-reminders";
import {
  listRecommendationsByIds,
  type Recommendation,
} from "@/db/repositories";
import {
  finishSession,
  type ActiveSetState,
} from "@/domain/session/runtime";
import { useT } from "@/providers/i18n-provider";
import { type ColorTokens } from "@/providers/theme-provider";
import { motion, spacing, typography, useThemedStyles } from "@/theme";

type Feel = "Easy" | "Solid" | "Hard";

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const HOLD_MS = 1600;
const SETTLE_MS = 700;
const ENTRANCE_MS = 420;
const REVEAL_MS = 480;
const REVEAL_FROM_Y = 14;
const CHECK_SIZE = 80;

/** Review answers. Held by the parent so a revisit does not wipe them. */
export type ReviewDraft = {
  feel: Feel | null;
  comment: string;
  skipReason: string;
  pain: boolean;
  painExerciseId: string | null;
};

export const EMPTY_REVIEW_DRAFT: ReviewDraft = {
  feel: null,
  comment: "",
  skipReason: "",
  pain: false,
  painExerciseId: null,
};

type Props = {
  state: ActiveSetState;
  clock: number;
  draft: ReviewDraft;
  onDraftChange: (change: Partial<ReviewDraft>) => void;
  /** True once the celebration has played for this session. */
  celebrated: boolean;
  onCelebrated: () => void;
  onOpenList?: () => void;
};

/**
 * Session review with a two-phase celebration: full-screen hero beat, then
 * settle into the header while the rest of the form fades in.
 */
export function SessionComplete({
  state,
  clock,
  draft,
  onDraftChange,
  celebrated,
  onCelebrated,
  onOpenList,
}: Props) {
  const t = useT();
  const styles = useThemedStyles(createStyles);
  const reduced = useReducedMotion();
  const { height: windowHeight } = useWindowDimensions();

  const { feel, comment, skipReason, pain, painExerciseId } = draft;
  // Read once: coming back to the review shows it without replaying anything.
  const [seenBefore] = useState(celebrated);
  const instant = !!reduced || seenBefore;
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(instant);
  const [step, setStep] = useState<"review" | "recommendations">("review");
  const [recs, setRecs] = useState<Recommendation[]>([]);
  const [recap, setRecap] = useState<SessionRecap | null>(null);
  const createdRecIds = useRef<string[]>([]);
  const busy = useRef(false);
  const sequenceStarted = useRef(false);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heroRef = useRef<ElementRef<typeof View>>(null);

  const heroOpacity = useSharedValue(instant ? 1 : 0);
  const heroTranslateY = useSharedValue(0);
  const heroScale = useSharedValue(instant ? 1 : 0.94);
  const haloOpacity = useSharedValue(0);
  const checkScale = useSharedValue(instant ? 1 : 0.92);

  useEffect(() => {
    onCelebrated();
  }, [onCelebrated]);

  const feels = useMemo(
    () =>
      [
        { value: "Easy" as const, label: t("session.feelEasy") },
        { value: "Solid" as const, label: t("session.feelSolid") },
        { value: "Hard" as const, label: t("session.feelHard") },
      ] as const,
    [t],
  );

  useEffect(() => {
    let cancelled = false;
    getSessionRecap(state.workoutLogId)
      .then((result) => {
        if (!cancelled) setRecap(result);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [state.workoutLogId]);

  useEffect(() => {
    if (!reduced || seenBefore) return;
    void Haptics.celebrateAsync();
    heroOpacity.set(
      withTiming(1, { duration: motion.normal, easing: EASE_OUT }),
    );
  }, [reduced, seenBefore, heroOpacity]);

  useEffect(() => {
    return () => {
      if (settleTimer.current) clearTimeout(settleTimer.current);
      Haptics.cancelCelebrate();
    };
  }, []);

  const goHome = () => {
    router.replace("/(app)/(tabs)/home");
  };

  const leaveWithPendingRecs = async () => {
    const pending = recs.filter((row) => row.status === "pending");
    if (pending.length > 0 || createdRecIds.current.length > 0) {
      const stillPending = await listRecommendationsByIds(createdRecIds.current);
      if (stillPending.some((row) => row.status === "pending")) {
        void scheduleAnalysisReadyNotification();
      }
    }
    goHome();
  };

  const reloadRecs = async () => {
    const rows = await listRecommendationsByIds(createdRecIds.current);
    const pending = rows.filter((row) => row.status === "pending");
    setRecs(pending);
    if (pending.length === 0) {
      goHome();
    }
  };

  const finish = async (withReview: boolean) => {
    if (busy.current) return;
    if (withReview && pain && !painExerciseId) {
      setReviewError(t("session.choosePainExercise"));
      return;
    }
    busy.current = true;
    try {
      const result = !withReview
        ? await finishSession(state)
        : await finishSession(state, {
            feel: feel || undefined,
            comment: comment || undefined,
            pain,
            painExerciseId: pain ? (painExerciseId ?? undefined) : undefined,
            skipReason: state.hadSkip ? skipReason || undefined : undefined,
          });
      createdRecIds.current = result.recommendationIds;
      if (result.newBadgeIds.length > 0) {
        void Haptics.recordAsync();
        showToast({
          tone: "accent",
          message: t("gamification.badgeUnlocked", {
            title: badgeTitle(result.newBadgeIds[result.newBadgeIds.length - 1]!),
          }),
        });
      }
      if (result.recommendationIds.length === 0) {
        goHome();
        return;
      }
      const rows = await listRecommendationsByIds(result.recommendationIds);
      const pending = rows.filter((row) => row.status === "pending");
      if (pending.length === 0) {
        goHome();
        return;
      }
      setRecs(pending);
      setStep("recommendations");
    } catch {
      setReviewError(t("session.saveFailed"));
    } finally {
      busy.current = false;
    }
  };

  const startSequence = (offsetY: number) => {
    if (sequenceStarted.current) return;
    sequenceStarted.current = true;

    if (instant) {
      setRevealed(true);
      return;
    }

    void Haptics.celebrateAsync();
    heroTranslateY.set(offsetY);
    heroOpacity.set(
      withTiming(1, { duration: ENTRANCE_MS, easing: EASE_OUT }),
    );
    heroScale.set(
      withTiming(1.08, { duration: ENTRANCE_MS, easing: EASE_OUT }),
    );
    checkScale.set(
      withTiming(1.12, { duration: ENTRANCE_MS, easing: EASE_OUT }),
    );
    haloOpacity.set(
      withTiming(0.28, { duration: ENTRANCE_MS, easing: EASE_OUT }),
    );

    const settleConfig = { duration: SETTLE_MS, easing: EASE_OUT };
    settleTimer.current = setTimeout(() => {
      heroTranslateY.set(withTiming(0, settleConfig));
      heroScale.set(withTiming(1, settleConfig));
      checkScale.set(withTiming(1, settleConfig));
      haloOpacity.set(withTiming(0, settleConfig));
      setRevealed(true);
    }, HOLD_MS);
  };

  const onHeroLayout = (_event: LayoutChangeEvent) => {
    if (sequenceStarted.current || instant) return;
    heroRef.current?.measureInWindow((_x, y, _w, h) => {
      if (sequenceStarted.current) return;
      const heroCenter = y + h / 2;
      const screenCenter = windowHeight / 2;
      startSequence(screenCenter - heroCenter);
    });
  };

  const heroStyle = useAnimatedStyle(() => ({
    opacity: heroOpacity.get(),
    transform: [
      { translateY: heroTranslateY.get() },
      { scale: heroScale.get() },
    ],
  }));

  const checkWrapStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.get() }],
  }));

  const haloStyle = useAnimatedStyle(() => ({
    opacity: haloOpacity.get(),
  }));

  const footer =
    step === "recommendations" ? (
      <Stack gap="sm">
        <Button
          size="lg"
          label={t("session.recsDone")}
          onPress={() => {
            void leaveWithPendingRecs();
          }}
        />
        <Button
          label={t("session.recsLater")}
          variant="tertiary"
          onPress={() => {
            void leaveWithPendingRecs();
          }}
        />
      </Stack>
    ) : revealed ? (
      <FadeIn duration={REVEAL_MS} fromY={REVEAL_FROM_Y} delay={80}>
        <Stack gap="sm">
          <Button
            size="lg"
            label={t("session.saveFinish")}
            onPress={() => {
              void finish(true);
            }}
          />
          <Button
            label={t("session.skipReview")}
            variant="tertiary"
            onPress={() => {
              void finish(false);
            }}
          />
        </Stack>
      </FadeIn>
    ) : undefined;

  if (step === "recommendations") {
    return (
      <Screen safe footer={footer}>
        <Stack gap="md">
          <Stack gap="xxs">
            <Text variant="eyebrow">{t("session.recsEyebrow")}</Text>
            <Text variant="title">{t("session.recsTitle")}</Text>
            <Text variant="bodySecondary">{t("session.recsBody")}</Text>
          </Stack>
          <RecommendationList items={recs} onChanged={reloadRecs} />
        </Stack>
      </Screen>
    );
  }

  return (
    <Screen safe footer={footer} scrollEnabled={revealed}>
      <Stack gap="lg">
        <View
          ref={heroRef}
          collapsable={false}
          onLayout={onHeroLayout}
        >
          <Animated.View style={[styles.reviewHeader, heroStyle]}>
            <View style={styles.checkStage}>
              <Animated.View
                pointerEvents="none"
                style={[styles.halo, haloStyle]}
              />
              <Animated.View style={checkWrapStyle}>
                <IconWell
                  icon={icons.checkmark}
                  tone="accent"
                  size={CHECK_SIZE}
                  round
                />
              </Animated.View>
            </View>
            <Text variant="eyebrow" style={styles.eyebrow}>
              {t("session.completeEyebrow")}
            </Text>
            <Text variant="display" style={styles.title}>
              {t("session.niceWork")}
            </Text>
          </Animated.View>
        </View>

        {revealed ? (
          <>
            <FadeIn delay={60} duration={REVEAL_MS} fromY={REVEAL_FROM_Y}>
              <StatSummary
                items={[
                  {
                    label: t("session.statTime"),
                    value: formatDuration(
                      (state.finishedAt ?? clock) - state.startedAt,
                    ),
                  },
                  {
                    label: t("session.statExercises"),
                    value: state.exercises.filter(
                      (e) => e.section !== "warmup",
                    ).length,
                  },
                  {
                    label: t("session.statSets"),
                    value: state.exercises
                      .filter((e) => e.section !== "warmup")
                      .reduce((sum, e) => sum + e.sets, 0),
                  },
                ]}
              />
            </FadeIn>

            {recap ? (
              <FadeIn delay={100} duration={REVEAL_MS} fromY={REVEAL_FROM_Y}>
                <SessionRecapCard recap={recap} />
              </FadeIn>
            ) : null}

            {state.hadSkip ? (
              <FadeIn delay={140} duration={REVEAL_MS} fromY={REVEAL_FROM_Y}>
                <Stack gap="sm">
                  <Pill
                    label={t("session.someSkipped")}
                    tone="warning"
                    icon={icons.skip}
                  />
                  {onOpenList ? (
                    <Button
                      label={t("session.returnToUnfinished")}
                      variant="secondary"
                      icon={icons.undo}
                      onPress={onOpenList}
                    />
                  ) : null}
                </Stack>
              </FadeIn>
            ) : null}

            <FadeIn delay={180} duration={REVEAL_MS} fromY={REVEAL_FROM_Y}>
              <Stack gap="xs">
                <Text variant="heading">{t("session.howDidItFeel")}</Text>
                <SegmentedControl
                  options={[...feels]}
                  value={feel}
                  onChange={(value) =>
                    onDraftChange({ feel: feel === value ? null : value })
                  }
                />
              </Stack>
            </FadeIn>

            <FadeIn delay={260} duration={REVEAL_MS} fromY={REVEAL_FROM_Y}>
              <TextField
                label={t("session.comment")}
                value={comment}
                onChangeText={(value) => onDraftChange({ comment: value })}
                placeholder={t("session.commentPlaceholder")}
                multiline
              />
            </FadeIn>

            <FadeIn delay={340} duration={REVEAL_MS} fromY={REVEAL_FROM_Y}>
              <Card>
                <View style={styles.painRow}>
                  <IconWell icon={icons.warning} tone="warning" />
                  <View style={styles.flex}>
                    <Text>{t("session.somethingHurt")}</Text>
                    <Text variant="caption">{t("session.painCaption")}</Text>
                  </View>
                  <ThemedSwitch
                    accessibilityLabel={t("session.flagPain")}
                    tone="warning"
                    value={pain}
                    onValueChange={(value) => {
                      onDraftChange({ pain: value });
                      setReviewError(null);
                    }}
                  />
                </View>
                {pain ? (
                  <View style={styles.painChoices}>
                    <Text variant="label">{t("session.whichExercise")}</Text>
                    <View style={styles.chipWrap}>
                      {state.exercises
                        .filter((exercise) => exercise.section !== "warmup")
                        .map((exercise) => (
                        <Chip
                          key={exercise.id}
                          label={displayName(
                            exercise.exercise_name,
                            t("common.exercise"),
                          )}
                          selected={painExerciseId === exercise.exercise_id}
                          onPress={() =>
                            onDraftChange({
                              painExerciseId: exercise.exercise_id,
                            })
                          }
                        />
                      ))}
                    </View>
                  </View>
                ) : null}
              </Card>
            </FadeIn>

            {state.hadSkip ? (
              <FadeIn delay={420} duration={REVEAL_MS} fromY={REVEAL_FROM_Y}>
                <TextField
                  label={t("session.whySkip")}
                  value={skipReason}
                  onChangeText={(value) =>
                    onDraftChange({ skipReason: value })
                  }
                />
              </FadeIn>
            ) : null}

            {reviewError ? (
              <FadeIn delay={460} duration={REVEAL_MS} fromY={REVEAL_FROM_Y}>
                <Text variant="caption" style={styles.danger}>
                  {reviewError}
                </Text>
              </FadeIn>
            ) : null}
          </>
        ) : null}
      </Stack>
    </Screen>
  );
}

function displayName(name: string | null | undefined, fallback: string) {
  if (!name) return fallback;
  return exerciseDisplayName(name, "library");
}

function createStyles(colors: ColorTokens) {
  return {
  reviewHeader: {
    alignItems: "center" as const,
    paddingTop: spacing.xl,
    gap: spacing.md,
  },
  checkStage: {
    alignItems: "center" as const,
    justifyContent: "center" as const,
    marginBottom: spacing.md,
    width: 148,
    height: 148,
  },
  halo: {
    position: "absolute" as const,
    width: 148,
    height: 148,
    borderRadius: 74,
    backgroundColor: colors.accent,
  },
  eyebrow: {
    letterSpacing: typography.tracking.wide * 2.5,
    textAlign: "center" as const,
  },
  title: {
    textAlign: "center" as const,
    fontSize: typography.size.hero,
    lineHeight: typography.size.hero + 4,
  },
  flex: {
    flex: 1,
  },
  painRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing.sm,
  },
  painChoices: {
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  chipWrap: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: spacing.xs,
  },
  danger: {
    color: colors.danger,
  },
  };
}
