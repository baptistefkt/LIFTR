import { StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { Text } from "@/components/text";
import { colors } from "@/theme";

type Props = {
  /** 0..1, how much of the rest has elapsed. */
  progress: number;
  remainingSec: number;
  size?: number;
};

const STROKE = 10;

/** Countdown ring with a tabular readout; the ring drains as rest elapses. */
export function RestRing({ progress, remainingSec, size = 240 }: Props) {
  const radius = (size - STROKE) / 2;
  const circumference = 2 * Math.PI * radius;
  const remaining = 1 - Math.min(1, Math.max(0, progress));

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={styles.svg}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.surfaceRaised}
          strokeWidth={STROKE}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.accent}
          strokeWidth={STROKE}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - remaining)}
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <View style={styles.center} accessibilityRole="timer">
        <Text variant="eyebrow">Rest</Text>
        <Text variant="display" tabular>
          {remainingSec}
        </Text>
        <Text variant="caption">seconds</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  svg: {
    position: "absolute",
  },
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
});
