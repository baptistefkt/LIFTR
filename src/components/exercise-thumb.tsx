import { Image } from "expo-image";
import { View } from "react-native";
import { exerciseThumbSource } from "@/data/exercise-media";
import { type ColorTokens } from "@/providers/theme-provider";
import { radius, useThemedStyles } from "@/theme";

export const EXERCISE_THUMB_SIZE = 52;

type Props = {
  /** Canonical exercise name used for media lookup. */
  name: string | null | undefined;
  accessibilityLabel?: string;
};

/**
 * Fixed-size representative-pose thumb. Always reserves space; empty when no media
 * so list/card rows stay aligned.
 */
export function ExerciseThumb({ name, accessibilityLabel }: Props) {
  const styles = useThemedStyles(createStyles);
  const source = exerciseThumbSource(name);

  return (
    <View style={styles.slot}>
      {source ? (
        <Image
          source={source}
          recyclingKey={name ?? undefined}
          style={styles.image}
          contentFit="cover"
          accessibilityLabel={accessibilityLabel}
        />
      ) : null}
    </View>
  );
}

function createStyles(_colors: ColorTokens) {
  return {
    slot: {
      width: EXERCISE_THUMB_SIZE,
      height: EXERCISE_THUMB_SIZE,
      borderRadius: radius.sm,
      borderCurve: "continuous" as const,
      overflow: "hidden" as const,
      backgroundColor: "transparent",
    },
    image: {
      width: EXERCISE_THUMB_SIZE,
      height: EXERCISE_THUMB_SIZE,
    },
  };
}
