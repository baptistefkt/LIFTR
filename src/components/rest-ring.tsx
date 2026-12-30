import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { Text } from "@/components/text";
import { useAppActive } from "@/hooks/use-app-active";
import { useDeadlineNow } from "@/hooks/use-deadline-now";
import { useT } from "@/providers/i18n-provider";
import { useColors, type ColorTokens } from "@/providers/theme-provider";
import { useThemedStyles } from "@/theme";

type Props = {
  /** Absolute deadline (ms since epoch). */
  endsAt: number;
  /** Full rest length in seconds (grows if rest is extended). */
  totalSec: number;
  paused?: boolean;
  pausedAt?: number | null;
  size?: number;
  /** Line above the number. Defaults to "Rest". */
  label?: string;
  /** Color of the draining arc. Defaults to the accent. */
  color?: string;
};

const STROKE = 10;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Countdown ring — continuous linear drain synced to the rest deadline. */
export function RestRing({
  endsAt,
  totalSec,
  paused = false,
  pausedAt,
  size = 240,
  label,
  color,
}: Props) {
  const t = useT();
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const reduced = useReducedMotion();
  const appActive = useAppActive();
  const now = useDeadlineNow(!paused, paused ? pausedAt : null, endsAt);
  const remainingSec = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const ringRadius = (size - STROKE) / 2;
  const circumference = 2 * Math.PI * ringRadius;
  const progress = useSharedValue(0);

  useEffect(() => {
    const clock = paused && pausedAt != null ? pausedAt : Date.now();
    const remainingMs = Math.max(0, endsAt - clock);
    const totalMs = Math.max(1, totalSec * 1000);
    const elapsed = Math.min(1, Math.max(0, 1 - remainingMs / totalMs));

    cancelAnimation(progress);
    progress.set(elapsed);

    if (paused || remainingMs <= 0 || !appActive || reduced) return;

    progress.set(
      withTiming(1, {
        duration: remainingMs,
        easing: Easing.linear,
      }),
    );
  }, [appActive, endsAt, paused, pausedAt, progress, reduced, totalSec]);

  useEffect(() => {
    if (!reduced) return;
    const remainingMs = Math.max(0, endsAt - now);
    const totalMs = Math.max(1, totalSec * 1000);
    progress.set(Math.min(1, Math.max(0, 1 - remainingMs / totalMs)));
  }, [endsAt, now, progress, reduced, totalSec]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * progress.get(),
  }));

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={styles.svg}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={ringRadius}
          stroke={colors.surfaceRaised}
          strokeWidth={STROKE}
          fill="none"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={ringRadius}
          stroke={color ?? colors.accent}
          strokeWidth={STROKE}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          animatedProps={animatedProps}
        />
      </Svg>
      <View style={styles.center} accessibilityRole="timer">
        <Text variant="eyebrow">{label ?? t("session.rest")}</Text>
        <Text variant="display" tabular>
          {remainingSec}
        </Text>
        <Text variant="caption">{t("session.secondsUnit")}</Text>
      </View>
    </View>
  );
}

function createStyles(_colors: ColorTokens) {
  return {
    // Turned so the arc starts at 12 o'clock. Rotating the whole canvas
    // behaves the same on native and web.
    svg: {
      position: "absolute" as const,
      transform: [{ rotate: "-90deg" }],
    },
    center: {
      ...StyleSheet.absoluteFill,
      alignItems: "center" as const,
      justifyContent: "center" as const,
    },
  };
}
