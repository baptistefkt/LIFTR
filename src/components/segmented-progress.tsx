import { View } from "react-native";
import { type ColorTokens } from "@/providers/theme-provider";
import { useThemedStyles, radius } from "@/theme";

type Props = {
  /** One value (0..1) per segment. */
  segments: number[];
  /** `neutral` is for progress that doesn't count as work, like a warm-up. */
  tone?: "accent" | "neutral";
};

/** Thin multi-segment progress bar, one segment per exercise. */
export function SegmentedProgress({ segments, tone = "accent" }: Props) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.row} accessibilityRole="progressbar">
      {segments.map((value, index) => (
        <View key={index} style={styles.track}>
          <View
            style={[
              styles.fill,
              tone === "neutral" ? styles.fillNeutral : null,
              { width: `${Math.min(1, Math.max(0, value)) * 100}%` },
            ]}
          />
        </View>
      ))}
    </View>
  );
}

function createStyles(colors: ColorTokens) {
  return {
    row: {
      flexDirection: "row" as const,
      gap: 4,
    },
    track: {
      flex: 1,
      height: 4,
      borderRadius: radius.full,
      backgroundColor: colors.surfaceRaised,
      overflow: "hidden" as const,
    },
    fill: {
      height: "100%",
      borderRadius: radius.full,
      backgroundColor: colors.accent,
    },
    fillNeutral: {
      backgroundColor: colors.text,
    },
  };
}
