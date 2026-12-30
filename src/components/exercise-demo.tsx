import { useEffect, useRef } from "react";
import { Image, type ImageSource } from "expo-image";
import { View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { useAppActive } from "@/hooks/use-app-active";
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

/** Stop looping after a few cycles so the decoder is not busy for the whole set. */
const DEMO_PLAY_MS = 6000;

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
  const reduced = useReducedMotion();
  const appActive = useAppActive();
  const imageRef = useRef<Image>(null);
  const px = SIZE_PX[size];
  const shouldPlay = !reduced && appActive;

  useEffect(() => {
    const image = imageRef.current;
    if (!image) return;

    if (!shouldPlay) {
      void image.stopAnimating();
      return;
    }

    void image.startAnimating();
    const stopId = setTimeout(() => {
      void imageRef.current?.stopAnimating();
    }, DEMO_PLAY_MS);

    return () => {
      clearTimeout(stopId);
      void image.stopAnimating();
    };
  }, [shouldPlay, source]);

  return (
    <View style={[size === "md" ? styles.frameMd : styles.frameLg]}>
      <Image
        ref={imageRef}
        source={source}
        style={{ width: px, height: px }}
        contentFit="contain"
        autoplay={shouldPlay}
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
