import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/components/text";
import { spacing } from "@/theme";

type Props = {
  title: string;
  /** Small line above the title (e.g. the date). */
  eyebrow?: string;
  /** String body line, or custom meta (e.g. pills matching session cards). */
  subtitle?: ReactNode;
  right?: ReactNode;
};

/** Large in-screen title used on tab roots (their native header is hidden). */
export function ScreenHeader({ title, eyebrow, subtitle, right }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        {eyebrow ? <Text variant="eyebrow">{eyebrow}</Text> : null}
        <Text variant="largeTitle" numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
        {typeof subtitle === "string" ? (
          <Text variant="bodySecondary">{subtitle}</Text>
        ) : (
          subtitle
        )}
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  copy: {
    flex: 1,
    gap: spacing.xxs,
    minWidth: 0,
  },
  right: {
    paddingBottom: 2,
  },
});
