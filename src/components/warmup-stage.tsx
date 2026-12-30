import { View } from "react-native";
import type { ImageSource } from "expo-image";
import { ExerciseDemo } from "@/components/exercise-demo";
import { Text } from "@/components/text";
import { useDeadlineNow } from "@/hooks/use-deadline-now";
import { useT } from "@/providers/i18n-provider";
import { type ColorTokens } from "@/providers/theme-provider";
import { useThemedStyles, spacing } from "@/theme";

type Props = {
  name: string;
  cue: string | null;
  workStartedAt: number | null | undefined;
  targetSec: number;
  pausedAt?: number | null;
  /** Looping schematic for the current warm-up move, when one exists. */
  demo?: ImageSource | null;
};

/**
 * Warm-up work layout, aligned with duration exercises: demo, name, then a
 * big seconds countdown. Cues sit under the name.
 */
export function WarmupStage({
  name,
  cue,
  workStartedAt,
  targetSec,
  pausedAt,
  demo,
}: Props) {
  const t = useT();
  const styles = useThemedStyles(createStyles);
  const endsAt =
    workStartedAt != null && targetSec > 0
      ? workStartedAt + targetSec * 1000
      : null;
  const now = useDeadlineNow(endsAt != null, pausedAt, endsAt);
  const remainingSec =
    endsAt == null ? targetSec : Math.max(0, Math.ceil((endsAt - now) / 1000));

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
