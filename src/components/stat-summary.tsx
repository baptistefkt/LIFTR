import { StyleSheet, View } from "react-native";
import { Card } from "@/components/card";
import { Text } from "@/components/text";
import { colors, spacing } from "@/theme";

type Item = { label: string; value: string | number };

type Props = {
  items: Item[];
};

/** One card, N big numbers separated by hairlines. */
export function StatSummary({ items }: Props) {
  return (
    <Card padded={false}>
      <View style={styles.row}>
        {items.map((item, index) => (
          <View
            key={item.label}
            style={[styles.cell, index > 0 && styles.divider]}
          >
            <Text variant="headline" tabular numberOfLines={1}>
              {item.value}
            </Text>
            <Text variant="caption" numberOfLines={1}>
              {item.label}
            </Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
  },
  cell: {
    flex: 1,
    gap: 2,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  divider: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: colors.hairline,
  },
});
