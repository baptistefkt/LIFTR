import { useState } from "react";
import {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  View,
} from "react-native";
import { router } from "expo-router";
import { Card } from "@/components/card";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { Pill } from "@/components/pill";
import { EmptyState } from "@/components/empty-state";
import { icons } from "@/components/icon";
import { openSession } from "@/lib/open-session";
import { confirmDiscardSession } from "@/lib/confirm-discard";
import { formatEstimatedDuration } from "@/lib/format";
import type { HomeHeroCard } from "@/db/repositories";
import type { ActiveSetState } from "@/domain/session/runtime";
import { type ColorTokens } from "@/providers/theme-provider";
import { radius, spacing, useThemedStyles } from "@/theme";
import { exerciseDisplayName } from "@/i18n/display";
import { useT } from "@/providers/i18n-provider";

type Props = {
  cards: HomeHeroCard[];
  onChanged: () => void;
};

const PAGE_GAP = spacing.sm;

export function HomeHeroPager({ cards, onChanged }: Props) {
  const t = useT();
  const styles = useThemedStyles(createStyles);
  const [rawPage, setPage] = useState(0);
  const [pageWidth, setPageWidth] = useState(0);
  // Cards can disappear (finish/discard) while the pager is on the last one.
  const page = Math.min(rawPage, Math.max(0, cards.length - 1));

  if (cards.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={icons.program}
          title={t("home.hero.emptyTitle")}
          body={t("home.hero.emptyBody")}
          actionLabel={t("home.hero.createProgram")}
          onAction={() => router.push("/(app)/(tabs)/programs")}
        />
      </Card>
    );
  }

  function onLayout(event: LayoutChangeEvent) {
    const next = event.nativeEvent.layout.width;
    if (next > 0 && next !== pageWidth) setPageWidth(next);
  }

  function onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    if (pageWidth <= 0) return;
    const x = event.nativeEvent.contentOffset.x;
    const next = Math.round(x / (pageWidth + PAGE_GAP));
    if (next !== page && next >= 0 && next < cards.length) {
      setPage(next);
    }
  }

  return (
    <View style={styles.wrap} onLayout={onLayout}>
      {pageWidth > 0 ? (
        <ScrollView
          horizontal
          pagingEnabled={false}
          decelerationRate="fast"
          snapToInterval={pageWidth + PAGE_GAP}
          snapToAlignment="start"
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          contentContainerStyle={{ gap: PAGE_GAP }}
        >
          {cards.map((card) => (
            <View key={cardKey(card)} style={{ width: pageWidth }}>
              <HeroCard card={card} onChanged={onChanged} />
            </View>
          ))}
        </ScrollView>
      ) : null}
      {cards.length > 1 ? (
        <View style={styles.dots} accessibilityRole="adjustable">
          {cards.map((card, index) => (
            <View
              key={cardKey(card)}
              style={[styles.dot, index === page && styles.dotOn]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** Warm-up moves and main exercises are counted separately, as in the session. */
function resumeProgressLabel(
  state: ActiveSetState,
  t: (scope: string, options?: Record<string, unknown>) => string,
) {
  const current = state.exercises[state.exerciseIndex];
  const inWarmup = current?.section === "warmup";
  const block = state.exercises.filter(
    (exercise) => (exercise.section === "warmup") === inWarmup,
  );
  const position = Math.max(1, block.findIndex((e) => e.id === current?.id) + 1);
  if (inWarmup) {
    return `${t("session.warmup")} · ${t("session.moveOf", {
      current: position,
      total: block.length,
    })}`;
  }
  return t("home.hero.setProgress", {
    set: state.setIndex + 1,
    exercise: position,
    total: block.length,
  });
}

function HeroCard({
  card,
  onChanged,
}: {
  card: HomeHeroCard;
  onChanged: () => void;
}) {
  const t = useT();
  const styles = useThemedStyles(createStyles);

  if (card.kind === "resume") {
    const { state } = card;
    const rawName = state.exercises[state.exerciseIndex]?.exercise_name;
    const exercise = rawName
      ? exerciseDisplayName(rawName)
      : t("home.hero.pickUp");
    return (
      <Card tone="raised" style={[styles.hero, styles.heroResume]}>
        <Stack gap="md">
          <View style={styles.heroTop}>
            <Pill
              label={t("home.hero.inProgress")}
              tone="warning"
              icon={icons.timer}
            />
          </View>
          <Stack gap="xxs">
            <Text variant="headline" numberOfLines={2}>
              {exercise}
            </Text>
            <Text variant="bodySecondary" tabular>
              {card.sessionName}
              {card.programName ? ` · ${card.programName}` : ""}
            </Text>
            <Text variant="caption" tabular>
              {resumeProgressLabel(state, t)}
            </Text>
          </Stack>
          <Stack gap="md">
            <Button
              size="lg"
              label={t("common.resume")}
              icon={icons.play}
              onPress={() => router.push("/(app)/session")}
            />
            <Button
              label={t("home.hero.discard")}
              variant="tertiary"
              size="sm"
              onPress={() => confirmDiscardSession(state, onChanged)}
            />
          </Stack>
        </Stack>
      </Card>
    );
  }

  const session = card.session;
  const count = session.exercise_count ?? 0;
  const durationLabel = formatEstimatedDuration(
    session.estimated_duration_sec ?? 0,
  );
  const scheduled = card.kind === "scheduled";
  const pill = scheduled ? (
    <Pill
      label={t("home.hero.scheduledToday")}
      tone="accent"
      icon={icons.calendar}
      solid
    />
  ) : (
    <Pill
      label={t("home.hero.upNext")}
      tone="accent"
      icon={icons.play}
    />
  );

  return (
    <Card
      tone="raised"
      style={[styles.hero, scheduled && styles.heroScheduled]}
    >
      <Stack gap="md">
        <View style={styles.heroTop}>{pill}</View>
        <Stack gap="xxs">
          <Text variant="headline" numberOfLines={2}>
            {session.name}
          </Text>
          <Text variant="bodySecondary" numberOfLines={1}>
            {session.program_name}
            {count > 0
              ? ` · ${t("home.hero.exerciseCount", { count })}`
              : ""}
            {durationLabel ? ` · ${durationLabel}` : ""}
          </Text>
        </Stack>
        <Stack gap="md">
          <Button
            size="lg"
            label={t("home.hero.startSession")}
            icon={icons.play}
            onPress={() => {
              void openSession(session.id, session.program_id);
            }}
          />
          <Button
            label={t("home.hero.chooseAnother")}
            variant="tertiary"
            size="sm"
            onPress={() => router.push("/(app)/calendar")}
          />
        </Stack>
      </Stack>
    </Card>
  );
}

function cardKey(card: HomeHeroCard) {
  if (card.kind === "resume") return `resume:${card.state.workoutLogId}`;
  return `${card.kind}:${card.session.id}`;
}

function createStyles(colors: ColorTokens) {
  return {
  wrap: {
    gap: spacing.sm,
  },
  hero: {
    padding: spacing.lg,
    borderRadius: radius.xl,
  },
  heroScheduled: {
    borderColor: colors.accentBorder,
  },
  heroResume: {
    borderColor: colors.warningBorder,
  },
  heroTop: {
    flexDirection: "row" as const,
  },
  dots: {
    flexDirection: "row" as const,
    justifyContent: "center" as const,
    gap: spacing.xs,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.hairlineStrong,
  },
  dotOn: {
    backgroundColor: colors.accent,
    width: 16,
  },
  };
}
