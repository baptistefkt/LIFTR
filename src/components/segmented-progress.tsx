import { StyleSheet, View } from "react-native";
import { colors, radius } from "@/theme";

type Props = {
  /** One value (0..1) per segment. */
  segments: number[];
};

/** Thin multi-segment progress bar, one segment per exercise. */
export function SegmentedProgress({ segments }: Props) {
  return (
    <View style={styles.row} accessibilityRole="progressbar">
      {segments.map((value, index) => (
        <View key={index} style={styles.track}>
          <View
            style={[
              styles.fill,
              { width: `${Math.min(1, Math.max(0, value)) * 100}%` },
            ]}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 4,
  },
  track: {
    flex: 1,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceRaised,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: radius.full,
    backgroundColor: colors.accent,
  },
});
