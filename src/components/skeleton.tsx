import { useEffect } from "react";
import { View, type ViewStyle } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
} from "react-native-reanimated";
import { type ColorTokens } from "@/providers/theme-provider";
import { useThemedStyles, radius, spacing } from "@/theme";

type Props = {
  width?: number | `${number}%`;
  height?: number;
  style?: ViewStyle;
};

export function Skeleton({ width = "100%", height = 16, style }: Props) {
  const styles = useThemedStyles(createStyles);
  const reduced = useReducedMotion();
  const opacity = useSharedValue(0.4);

  useEffect(() => {
    if (reduced) {
      opacity.value = 0.7;
      return;
    }
    opacity.value = withRepeat(
      withTiming(1, {
        duration: 900,
        easing: Easing.inOut(Easing.ease),
      }),
      -1,
      true,
    );
  }, [opacity, reduced]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[styles.base, { width, height }, animatedStyle, style]}
    />
  );
}

/** Placeholder that matches the hero card + list rhythm of the real screens. */
export function SkeletonRows({ count = 3 }: { count?: number }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.rows}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={styles.row}>
          <Skeleton height={36} width={36} style={styles.well} />
          <View style={styles.copy}>
            <Skeleton height={16} width="55%" />
            <Skeleton height={12} width="35%" />
          </View>
        </View>
      ))}
    </View>
  );
}

function createStyles(colors: ColorTokens) {
  return {
    base: {
      backgroundColor: colors.surfaceRaised,
      borderRadius: radius.sm,
      borderCurve: "continuous" as const,
    },
    rows: {
      gap: spacing.sm,
    },
    row: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      gap: spacing.sm,
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderCurve: "continuous" as const,
      padding: spacing.md,
    },
    well: {
      borderRadius: radius.sm,
    },
    copy: {
      flex: 1,
      gap: spacing.xs,
    },
  };
}