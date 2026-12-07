import { StyleSheet, View } from "react-native";
import type { IconName } from "@/components/icon";
import { IconWell } from "@/components/icon-well";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { spacing } from "@/theme";

type Props = {
  icon: IconName;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({
  icon,
  title,
  body,
  actionLabel,
  onAction,
}: Props) {
  return (
    <View style={styles.wrap}>
      <IconWell icon={icon} tone="accent" size={56} round />
      <View style={styles.copy}>
        <Text variant="title" style={styles.center}>
          {title}
        </Text>
        <Text variant="bodySecondary" style={styles.center}>
          {body}
        </Text>
      </View>
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} style={styles.cta} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.md,
    alignItems: "center",
    gap: spacing.md,
  },
  copy: {
    gap: spacing.xs,
    maxWidth: 300,
  },
  center: {
    textAlign: "center",
  },
  cta: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xl,
  },
});
