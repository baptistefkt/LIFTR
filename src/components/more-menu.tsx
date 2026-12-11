import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { IconButton } from "@/components/icon-button";
import { Sheet } from "@/components/sheet";
import { Text } from "@/components/text";
import { Icon, icons, type IconName } from "@/components/icon";
import { useT } from "@/providers/i18n-provider";
import { type ColorTokens } from "@/providers/theme-provider";
import { spacing, typography, useThemedStyles } from "@/theme";

export type MoreMenuAction = {
  id: string;
  title: string;
  icon: IconName;
  destructive?: boolean;
  onPress: () => void;
};

type Props = {
  actions: MoreMenuAction[];
  label?: string;
};

/**
 * Header overflow menu (⋯). Uses the app Sheet so it works in Expo Go —
 * native `@expo/ui` menus need a custom/dev client.
 */
export function MoreMenu({ actions, label }: Props) {
  const t = useT();
  const styles = useThemedStyles(createStyles);
  const [open, setOpen] = useState(false);
  const resolvedLabel = label ?? t("common.more");

  return (
    <>
      <IconButton
        icon={icons.more}
        label={resolvedLabel}
        variant="filled"
        onPress={() => setOpen(true)}
      />
      <Sheet visible={open} onDismiss={() => setOpen(false)} size="fit">
        <View style={styles.list}>
          {actions.map((action, index) => (
            <View key={action.id}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={action.title}
                onPress={() => {
                  setOpen(false);
                  action.onPress();
                }}
                style={({ pressed }) => [
                  styles.row,
                  pressed && styles.pressed,
                ]}
              >
                <Icon
                  name={action.icon}
                  size={18}
                  tone={action.destructive ? "danger" : "strong"}
                />
                <Text
                  style={[
                    styles.label,
                    action.destructive ? styles.destructive : null,
                  ]}
                >
                  {action.title}
                </Text>
              </Pressable>
              {index < actions.length - 1 ? (
                <View style={styles.separator} />
              ) : null}
            </View>
          ))}
        </View>
      </Sheet>
    </>
  );
}

function createStyles(colors: ColorTokens) {
  return {
  list: {
    paddingBottom: spacing.xs,
  },
  row: {
    minHeight: 52,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  pressed: {
    opacity: 0.7,
  },
  label: {
    flex: 1,
    fontSize: typography.size.heading,
    color: colors.text,
  },
  destructive: {
    color: colors.danger,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.hairline,
  },
  };
}
