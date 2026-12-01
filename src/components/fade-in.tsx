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
};

export function FadeIn({ children, delay = 0 }: Props) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(8);

  useEffect(() => {
    const config = {
      duration: motion.normal,
      easing: Easing.out(Easing.cubic),
    };
    const timer = setTimeout(() => {
      opacity.value = withTiming(1, config);
      translateY.value = withTiming(0, config);
    }, delay);
    return () => clearTimeout(timer);
  }, [delay, opacity, translateY]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return <Animated.View style={style}>{children}</Animated.View>;
}
