import { StyleSheet, View } from "react-native";
import { Icon, type IconName } from "@/components/icon";
import { Text } from "@/components/text";
import { Button } from "@/components/button";
import { Stack } from "@/components/stack";
import { colors, spacing } from "@/theme";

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
      <Stack gap="sm" style={styles.inner}>
        <View style={styles.iconWell}>
          <Icon name={icon} size={28} color={colors.primary} />
        </View>
        <Text variant="title" style={styles.center}>
          {title}
        </Text>
        <Text variant="bodySecondary" style={styles.center}>
          {body}
        </Text>
        {actionLabel && onAction ? (
          <Button label={actionLabel} onPress={onAction} style={styles.cta} />
        ) : null}
      </Stack>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.md,
    alignItems: "center",
  },
  inner: {
    alignItems: "center",
    maxWidth: 320,
  },
  iconWell: {
    width: spacing.xxxl + spacing.sm,
    height: spacing.xxxl + spacing.sm,
    borderRadius: spacing.xxxl,
    backgroundColor: colors.bgMuted,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  center: {
    textAlign: "center",
  },
  cta: {
    alignSelf: "stretch",
    marginTop: spacing.xs,
  },
});
