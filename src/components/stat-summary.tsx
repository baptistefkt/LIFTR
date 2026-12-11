import { StyleSheet, View } from "react-native";
import { Card } from "@/components/card";
import { Text } from "@/components/text";
import { type ColorTokens } from "@/providers/theme-provider";
import { spacing, useThemedStyles } from "@/theme";

type Item = { label: string; value: string | number };

type Props = {
  items: Item[];
};

/** One card, N big numbers separated by hairlines. Lead value carries accent. */
export function StatSummary({ items }: Props) {
  const styles = useThemedStyles(createStyles);
  return (
    <Card padded={false} style={styles.card}>
      <View style={styles.row}>
        {items.map((item, index) => (
          <View
            key={item.label}
            style={[styles.cell, index > 0 && styles.divider]}
          >
            <Text
              variant="headline"
              tabular
              numberOfLines={1}
              style={index === 0 ? styles.leadValue : undefined}
            >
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

function createStyles(colors: ColorTokens) {
  return {
  card: {
    borderColor: colors.accentBorder,
  },
  row: {
    flexDirection: "row" as const,
  },
  cell: {
    flex: 1,
    gap: 2,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  leadValue: {
    color: colors.accent,
  },
  divider: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: colors.hairline,
  },
  };
}
