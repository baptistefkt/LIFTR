import { StyleSheet, View } from "react-native";
import { Text } from "@/components/text";
import { colors, radius, typography } from "@/theme";

type Props = {
  size?: number;
};

/** LIFTR wordmark: heavy tight caps with a lime full stop. */
export function Wordmark({ size = 44 }: Props) {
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

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
  },
  word: {
    fontFamily: typography.family.extrabold,
    color: colors.text,
  },
  dot: {
    borderRadius: radius.full,
    backgroundColor: colors.accent,
  },
});
