import { View } from "react-native";
import { Card } from "@/components/card";
import { ExerciseThumb } from "@/components/exercise-thumb";
import { Text } from "@/components/text";
import { exerciseThumbSource } from "@/data/exercise-media";
import { useT } from "@/providers/i18n-provider";
import { type ColorTokens } from "@/providers/theme-provider";
import { useThemedStyles, spacing } from "@/theme";

type Props = {
  /** Canonical exercise name, used for the thumbnail lookup. */
  mediaName: string | null | undefined;
  title: string;
  detail: string;
};

/** The exercise coming up, shown while resting and after the warm-up. */
export function UpNextCard({ mediaName, title, detail }: Props) {
  const t = useT();
  const styles = useThemedStyles(createStyles);

  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        {exerciseThumbSource(mediaName) ? (
          <ExerciseThumb name={mediaName} />
        ) : null}
        <View style={styles.copy}>
          <Text variant="eyebrow">{t("session.upNext")}</Text>
          <Text variant="heading" numberOfLines={2}>
            {title}
          </Text>
          <Text variant="bodySecondary" tabular>
            {detail}
          </Text>
        </View>
      </View>
    </Card>
  );
}

function createStyles(_colors: ColorTokens) {
  return {
    card: {
      alignSelf: "stretch" as const,
      marginTop: spacing.lg,
    },
    row: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      gap: spacing.sm,
    },
    copy: {
      flex: 1,
    },
  };
}
