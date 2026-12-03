import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/text";
import { Icon, type IconName } from "@/components/icon";
import { spacing } from "@/theme";

type Props = {
  title: string;
  actionLabel?: string;
  actionIcon?: IconName;
  onAction?: () => void;
};

export function SectionHeader({ title, actionLabel, actionIcon, onAction }: Props) {
  return (
    <View style={styles.row}>
      <Text variant="heading" style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          hitSlop={spacing.sm}
          style={styles.action}
        >
          {actionIcon ? <Icon name={actionIcon} size={14} tone="strong" /> : null}
          <Text variant="label">{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  title: {
    flex: 1,
  },
  action: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xxs + 2,
  },
});
