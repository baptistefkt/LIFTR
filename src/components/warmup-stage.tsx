import { View } from "react-native";
import type { ImageSource } from "expo-image";
import { ExerciseDemo } from "@/components/exercise-demo";
import { Text } from "@/components/text";
import { useT } from "@/providers/i18n-provider";
import { type ColorTokens } from "@/providers/theme-provider";
import { useThemedStyles, spacing } from "@/theme";

type Props = {
  name: string;
  cue: string | null;
  remainingSec: number;
  /** Looping schematic for the current warm-up move, when one exists. */
  demo?: ImageSource | null;
};

/**
 * Warm-up work layout, aligned with duration exercises: demo, name, then a
 * big seconds countdown. Cues sit under the name.
 */
export function WarmupStage({ name, cue, remainingSec, demo }: Props) {
  const t = useT();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.stage}>
      {demo ? (
        <ExerciseDemo source={demo} size="lg" accessibilityLabel={name} />
      ) : null}
      <Text variant="headline" numberOfLines={2} style={styles.centered}>
        {name}
      </Text>
      {cue ? (
        <Text variant="bodySecondary" style={[styles.centered, styles.cue]}>
          {cue}
        </Text>
      ) : null}
      <View style={styles.target}>
        <Text variant="display" tabular>
          {remainingSec}
        </Text>
        <Text variant="bodySecondary">{t("session.secondsLeft")}</Text>
      </View>
    </View>
  );
}

function createStyles(_colors: ColorTokens) {
  return {
    stage: {
      flex: 1,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      gap: spacing.sm,
    },
    centered: {
      textAlign: "center" as const,
    },
    cue: {
      maxWidth: 320,
    },
    target: {
      alignItems: "center" as const,
      marginVertical: spacing.xs,
    },
  };
}
