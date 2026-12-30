import { View } from "react-native";
import { Text } from "@/components/text";
import { useDeadlineNow } from "@/hooks/use-deadline-now";
import { useT } from "@/providers/i18n-provider";
import { type ColorTokens } from "@/providers/theme-provider";
import { spacing, useThemedStyles } from "@/theme";

type Props = {
  workStartedAt: number | null | undefined;
  targetSec: number;
  pausedAt?: number | null;
};

/** Seconds left on a timed set. Owns its own 1 Hz clock. */
export function DurationCountdown({
  workStartedAt,
  targetSec,
  pausedAt,
}: Props) {
  const t = useT();
  const styles = useThemedStyles(createStyles);
  const endsAt =
    workStartedAt != null && targetSec > 0
      ? workStartedAt + targetSec * 1000
      : null;
  const now = useDeadlineNow(endsAt != null, pausedAt, endsAt);
  const remaining =
    endsAt == null ? targetSec : Math.max(0, Math.ceil((endsAt - now) / 1000));

  return (
    <View style={styles.target}>
      <Text variant="display" tabular>
        {remaining}
      </Text>
      <Text variant="bodySecondary">{t("session.secondsLeft")}</Text>
    </View>
  );
}

function createStyles(_colors: ColorTokens) {
  return {
    target: {
      alignItems: "center" as const,
      marginVertical: spacing.xs,
    },
  };
}
