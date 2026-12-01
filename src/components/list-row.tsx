import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/text";
import { colors, radius, spacing } from "@/theme";

type RowProps = {
  title: string;
  subtitle?: string;
  onPress?: () => void;
  right?: string;
  last?: boolean;
};

export function ListGroup({ children }: { children: ReactNode }) {
  return <View style={styles.group}>{children}</View>;
}

export function ListRow({ title, subtitle, onPress, right, last }: RowProps) {
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.row,
        !last && styles.separator,
        pressed && onPress ? styles.pressed : null,
      ]}
    >
      <View style={styles.copy}>
        <Text>{title}</Text>
        {subtitle ? <Text variant="caption">{subtitle}</Text> : null}
      </View>
      {right ? <Text variant="label">{right}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.lg,
    borderCurve: "continuous",
    overflow: "hidden",
  },
  row: {
    minHeight: spacing.xxxl,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  separator: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  pressed: {
    backgroundColor: colors.bgMuted,
  },
  copy: {
    flex: 1,
    gap: spacing.xxs,
  },
});
