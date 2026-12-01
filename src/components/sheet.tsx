import { StyleSheet, View } from "react-native";
import type { ReactNode } from "react";
import { BottomSheet, Host } from "@expo/ui";
import { colors, spacing } from "@/theme";

type Props = {
  visible: boolean;
  onDismiss: () => void;
  children: ReactNode;
};

export function Sheet({ visible, onDismiss, children }: Props) {
  if (!visible) return null;

  return (
    <Host
      style={styles.host}
      colorScheme="dark"
      ignoreSafeArea="all"
    >
      <BottomSheet
        isPresented
        onDismiss={onDismiss}
        containerColor={colors.bgElevated}
        snapPoints={["half", "full"]}
        showDragIndicator
        contentPadding={{
          top: spacing.xs,
          bottom: spacing.lg,
          left: spacing.lg,
          right: spacing.lg,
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
    gap: spacing.sm,
  },
});
