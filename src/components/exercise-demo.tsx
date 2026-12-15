import { Image, type ImageSource } from "expo-image";
import { View } from "react-native";
import { useThemedStyles, spacing } from "@/theme";
import type { ColorTokens } from "@/providers/theme-provider";

type Size = "md" | "lg";

type Props = {
  source: ImageSource;
  /** `lg` = in-set hero; `md` = rest / up-next thumb. */
  size?: Size;
  accessibilityLabel?: string;
};

const SIZE_PX: Record<Size, number> = {
  md: 96,
  lg: 240,
};

/**
 * Looping schematic demo for the active exercise.
 * Renders nothing useful without a source — callers should gate on lookup.
 */
export function ExerciseDemo({
  source,
  size = "lg",
  accessibilityLabel,
}: Props) {
  const styles = useThemedStyles(createStyles);
  const px = SIZE_PX[size];

  return (
    <View style={[size === "md" ? styles.frameMd : styles.frameLg]}>
      <Image
        source={source}
        style={{ width: px, height: px }}
        contentFit="contain"
        autoplay
        accessibilityLabel={accessibilityLabel}
      />
    </View>
  );
}

function createStyles(_colors: ColorTokens) {
  return {
    frameLg: {
      marginBottom: spacing.xs,
    },
    frameMd: {
      marginBottom: spacing.xxs,
    },
  };
}
