import { useWindowDimensions, View } from "react-native";
import { RestRing } from "@/components/rest-ring";
import { Text } from "@/components/text";
import { useColors, type ColorTokens } from "@/providers/theme-provider";
import { useThemedStyles, spacing } from "@/theme";

type Props = {
  name: string;
  cue: string | null;
  /** Set while counting down to a move; absent while doing it. */
  waitingLabel?: string;
  endsAt: number;
  totalSec: number;
  remainingSec: number;
};

/**
 * The warm-up's single layout: get ready, move and changeover all keep the
 * ring, name and cue in the same place, so the screen never jumps.
 */
export function WarmupStage({
  name,
  cue,
  waitingLabel,
  endsAt,
  totalSec,
  remainingSec,
}: Props) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const { height } = useWindowDimensions();
  const compact = height < 740;

  return (
    <View style={styles.stage}>
      <RestRing
        endsAt={endsAt}
        totalSec={totalSec}
        remainingSec={remainingSec}
        size={compact ? 200 : 240}
        label={waitingLabel ?? " "}
        color={waitingLabel ? colors.textMuted : colors.text}
      />
      <View style={styles.copy}>
        <Text variant="headline" numberOfLines={2} style={styles.centered}>
          {name}
        </Text>
        {cue ? (
          <Text variant="bodySecondary" style={[styles.centered, styles.cue]}>
            {cue}
          </Text>
        ) : null}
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
      gap: spacing.lg,
    },
    copy: {
      alignItems: "center" as const,
      gap: spacing.xs,
      // Room for a two-line cue, so the ring stays put from move to move.
      minHeight: 92,
    },
    centered: {
      textAlign: "center" as const,
    },
    cue: {
      maxWidth: 320,
    },
  };
}
