import { StyleSheet, useWindowDimensions, View } from "react-native";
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
  const { width } = useWindowDimensions();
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
        {/* Explicit width: the native host does not constrain RN content, so rows
            with flex children would otherwise overflow on the right. */}
        <View style={[styles.body, { width: width - spacing.screen * 2 }]}>
          {children}
        </View>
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
