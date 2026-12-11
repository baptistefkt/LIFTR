import { View } from "react-native";
import { Text } from "@/components/text";
import { type ColorTokens } from "@/providers/theme-provider";
import { useThemedStyles, radius, typography } from "@/theme";

type Props = {
  size?: number;
};

/** LIFTR wordmark: heavy tight caps with a lime full stop. */
export function Wordmark({ size = 44 }: Props) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.row} accessibilityRole="header" accessibilityLabel="LIFTR">
      <Text
        style={[
          styles.word,
          { fontSize: size, lineHeight: size * 1.1, letterSpacing: -size * 0.03 },
        ]}
      >
        LIFTR
      </Text>
      <View
        style={[
          styles.dot,
          {
            width: size * 0.2,
            height: size * 0.2,
            marginLeft: size * 0.04,
            marginBottom: size * 0.14,
          },
        ]}
      />
    </View>
  );
}

function createStyles(colors: ColorTokens) {
  return {
    row: {
      flexDirection: "row" as const,
      alignItems: "flex-end" as const,
    },
    word: {
      fontFamily: typography.family.extrabold,
      color: colors.text,
    },
    dot: {
      borderRadius: radius.full,
      backgroundColor: colors.accent,
    },
  };
}