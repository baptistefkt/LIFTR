import { StyleSheet, View } from "react-native";
import type { ReactNode } from "react";
import { BottomSheet, Host } from "@expo/ui";
import { colors, spacing } from "@/theme";

type Props = {
  visible: boolean;
  onDismiss: () => void;
  children: ReactNode;
  /**
   * `fit` sizes to content, `half` is draggable between half and full height,
   * `full` always opens full height (use for sheets with a text field so the
   * keyboard never covers the actions).
   */
  size?: "fit" | "half" | "full";
};

export function Sheet({
  visible,
  onDismiss,
  children,
  size = "half",
}: Props) {
  if (!visible) return null;

  return (
    <Host style={styles.host} colorScheme="dark" ignoreSafeArea="all">
      <BottomSheet
        isPresented
        onDismiss={onDismiss}
        containerColor={colors.surface}
        snapPoints={
          size === "fit" ? undefined : size === "full" ? ["full"] : ["half", "full"]
        }
        showDragIndicator
        contentPadding={{
          top: spacing.sm,
          bottom: spacing.lg,
          left: spacing.screen,
          right: spacing.screen,
        }}
      >
        <View style={styles.body}>{children}</View>
      </BottomSheet>
    </Host>
  );
}

const styles = StyleSheet.create({
  host: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 10,
  },
  body: {
    gap: spacing.md,
  },
});
