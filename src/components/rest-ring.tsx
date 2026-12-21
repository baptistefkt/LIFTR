import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { Text } from "@/components/text";
import { useT } from "@/providers/i18n-provider";
import { useColors, type ColorTokens } from "@/providers/theme-provider";
import { useThemedStyles } from "@/theme";

type Props = {
  /** Absolute deadline (ms since epoch). */
  endsAt: number;
  /** Full rest length in seconds (grows if rest is extended). */
  totalSec: number;
  remainingSec: number;
  paused?: boolean;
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
  remainingSec,
  paused = false,
  size = 240,
  label,
  color,
}: Props) {
  const t = useT();
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const ringRadius = (size - STROKE) / 2;
  const circumference = 2 * Math.PI * ringRadius;
  const progress = useSharedValue(0);

  useEffect(() => {
    const now = Date.now();
    const remainingMs = Math.max(0, endsAt - now);
    const totalMs = Math.max(1, totalSec * 1000);
    const elapsed = Math.min(1, Math.max(0, 1 - remainingMs / totalMs));

    cancelAnimation(progress);
    progress.value = elapsed;

    if (paused || remainingMs <= 0) return;

    progress.value = withTiming(1, {
      duration: remainingMs,
      easing: Easing.linear,
    });
  }, [endsAt, totalSec, paused, progress]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * progress.value,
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