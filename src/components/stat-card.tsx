import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Icon, type IconName } from "@/components/icon";
import { Text } from "@/components/text";
import { Stack } from "@/components/stack";
import { colors, radius, shadows, spacing, typography } from "@/theme";

type Props = {
  label: string;
  value: string | number;
  icon?: IconName;
  footer?: ReactNode;
  compact?: boolean;
};

export function StatCard({ label, value, icon, footer, compact }: Props) {
  return (
    <View style={[styles.card, compact && styles.compact, shadows.sm]}>
      <Stack gap="xs">
        <Stack horizontal gap="xs" style={styles.top}>
          {icon ? <Icon name={icon} size={14} color={colors.primary} /> : null}
          <Text variant="caption" style={styles.label} numberOfLines={1}>
            {label}
          </Text>
        </Stack>
        <Text style={styles.value} numberOfLines={1}>
          {value}
        </Text>
        {footer}
      </Stack>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.lg,
    borderCurve: "continuous",
    padding: spacing.md,
    minWidth: 0,
  },
  compact: {
    padding: spacing.sm,
  },
  top: {
    minWidth: 0,
  },
  label: {
    flexShrink: 1,
  },
  value: {
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: colors.text,
  },
});
