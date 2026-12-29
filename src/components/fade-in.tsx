import { useEffect, type ReactNode } from "react";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  Easing,
} from "react-native-reanimated";
import { motion } from "@/theme";

type Props = {
  children: ReactNode;
  delay?: number;
  /** Defaults to `motion.normal`. */
  duration?: number;
  /** Initial upward offset before settling. Defaults to 8. */
  fromY?: number;
  /** Skip the entrance motion, e.g. the first paint after splash. */
  immediate?: boolean;
};

export function FadeIn({
  children,
  delay = 0,
  duration = motion.normal,
  fromY = 8,
  immediate = false,
}: Props) {
  const opacity = useSharedValue(immediate ? 1 : 0);
  const translateY = useSharedValue(immediate ? 0 : fromY);

  useEffect(() => {
    if (immediate) return;
    const config = {
      duration,
      easing: Easing.out(Easing.cubic),
    };
    const timer = setTimeout(() => {
      opacity.value = withTiming(1, config);
      translateY.value = withTiming(0, config);
    }, delay);
    return () => clearTimeout(timer);
  }, [delay, duration, fromY, immediate, opacity, translateY]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return <Animated.View style={style}>{children}</Animated.View>;
}
