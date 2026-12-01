import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/text";
import { Icon, icons } from "@/components/icon";
import { colors, radius, spacing } from "@/theme";

type RowProps = {
  title: string;
  subtitle?: string;
  onPress?: () => void;
  right?: ReactNode;
  leading?: ReactNode;
  showChevron?: boolean;
  last?: boolean;
};

export function ListGroup({ children }: { children: ReactNode }) {
  return <View style={styles.group}>{children}</View>;
}

export function ListRow({
  title,
  subtitle,
  onPress,
  right,
  leading,
  showChevron,
  last,
}: RowProps) {
  const chevron = showChevron ?? !!onPress;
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
      {leading ? <View style={styles.leading}>{leading}</View> : null}
      <View style={styles.copy}>
        <Text>{title}</Text>
        {subtitle ? <Text variant="caption">{subtitle}</Text> : null}
      </View>
      {right != null && right !== false ? (
        typeof right === "string" || typeof right === "number" ? (
          <Text variant="label">{right}</Text>
        ) : (
          right
        )
      ) : null}
      {chevron ? (
        <Icon name={icons.chevronRight} size={16} color={colors.textMuted} />
      ) : null}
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
    gap: spacing.sm,
  },
  separator: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  pressed: {
    backgroundColor: colors.bgMuted,
  },
  leading: {
    width: spacing.xl,
    alignItems: "center",
    justifyContent: "center",
  },
  copy: {
    flex: 1,
    gap: spacing.xxs,
    minWidth: 0,
  },
});
