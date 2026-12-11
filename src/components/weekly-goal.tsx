import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { Icon, icons } from "@/components/icon";
import { Stack } from "@/components/stack";
import { Text } from "@/components/text";
import { useT } from "@/providers/i18n-provider";
import { useColors, type ColorTokens } from "@/providers/theme-provider";
import { spacing, useThemedStyles } from "@/theme";

type Props = {
  done: number;
  goal: number;
  streakWeeks: number;
  freezeBanked: boolean;
  comeback: boolean;
};

const SIZE = 72;
const STROKE = 8;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Weekly session goal as a ring, with the weekly streak underneath. */
export function WeeklyGoal({
  done,
  goal,
  streakWeeks,
  freezeBanked,
  comeback,
}: Props) {
  const t = useT();
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const reduced = useReducedMotion();
  const fraction = Math.min(1, goal > 0 ? done / goal : 0);
  const complete = done >= goal;
  const progress = useSharedValue(reduced ? fraction : 0);

  useEffect(() => {
    progress.set(
      reduced
        ? fraction
        : withTiming(fraction, {
            duration: 700,
            easing: Easing.bezier(0.23, 1, 0.32, 1),
          }),
    );
  }, [fraction, reduced, progress]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: CIRCUMFERENCE * (1 - progress.get()),
  }));

  let caption: string;
  if (comeback && streakWeeks === 0) {
    caption = t("gamification.weeklyComeback");
  } else if (streakWeeks > 0) {
    caption = t("gamification.weeklyStreak", { count: streakWeeks });
  } else {
    caption = t("gamification.weeklyStart");
  }

  return (
    <View style={styles.row}>
      <View style={styles.ringWrap}>
        <Svg width={SIZE} height={SIZE} style={styles.svg}>
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            stroke={colors.surfaceRaised}
            strokeWidth={STROKE}
            fill="none"
          />
          <AnimatedCircle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            stroke={colors.accent}
            strokeWidth={STROKE}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
            animatedProps={animatedProps}
            rotation={-90}
            origin={`${SIZE / 2}, ${SIZE / 2}`}
          />
        </Svg>
        <View style={styles.center}>
          {complete ? (
            <Icon name={icons.checkmark} size={26} tone="accent" />
          ) : (
            <Text variant="headline" tabular>
              {done}/{goal}
            </Text>
          )}
        </View>
      </View>
      <Stack gap="xxs" style={styles.copy}>
        <Text variant="heading">
          {complete
            ? t("gamification.weeklyDone")
            : t("gamification.weeklyProgress", { done, goal })}
        </Text>
        <Text variant="bodySecondary">{caption}</Text>
        {freezeBanked ? (
          <View style={styles.freeze}>
            <Icon name={icons.sparkles} size={12} tone="accent" />
            <Text variant="caption" style={styles.freezeText}>
              {t("gamification.freezeBanked")}
            </Text>
          </View>
        ) : null}
      </Stack>
    </View>
  );
}

function createStyles(colors: ColorTokens) {
  return {
  row: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing.md,
  },
  ringWrap: { width: SIZE, height: SIZE },
  svg: { position: "absolute" as const },
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  copy: { flex: 1 },
  freeze: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing.xxs,
  },
  freezeText: { color: colors.accent },
  };
}
