import { useSyncExternalStore } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Button } from "@/components/button";
import { IconWell } from "@/components/icon-well";
import { Text } from "@/components/text";
import {
  closeDialog,
  getCurrentDialog,
  subscribeDialog,
  type DialogAction,
} from "@/lib/dialog";
import { colors, radius, spacing } from "@/theme";

const DEFAULT_ACTIONS: DialogAction[] = [{ label: "Got it", variant: "primary" }];

/** Renders the dialog requested through `showDialog`. Mount once at the root. */
export function DialogHost() {
  const dialog = useSyncExternalStore(
    subscribeDialog,
    getCurrentDialog,
    getCurrentDialog,
  );

  const dismiss = () => {
    const current = getCurrentDialog();
    closeDialog();
    current?.onDismiss?.();
  };

  const actions = dialog?.actions ?? DEFAULT_ACTIONS;

  return (
    <Modal
      visible={dialog != null}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={dismiss}
    >
      <View style={styles.root}>
        <Pressable
          accessibilityLabel="Dismiss"
          style={styles.backdrop}
          onPress={dismiss}
        />
        {dialog ? (
          <Animated.View
            key={dialog.title + (dialog.message ?? "")}
            entering={FadeInDown.duration(220)}
            style={styles.card}
            accessibilityViewIsModal
          >
            {dialog.icon ? (
              <IconWell
                icon={dialog.icon}
                tone={dialog.iconTone ?? "neutral"}
                size={48}
                round
              />
            ) : null}
            <View style={styles.copy}>
              <Text variant="title" style={styles.center}>
                {dialog.title}
              </Text>
              {dialog.message ? (
                <Text variant="bodySecondary" style={styles.center}>
                  {dialog.message}
                </Text>
              ) : null}
            </View>
            <View style={styles.actions}>
              {actions.map((action) => (
                <Button
                  key={action.label}
                  label={action.label}
                  variant={action.variant ?? "primary"}
                  style={
                    action.variant === "destructive" ? styles.destructive : undefined
                  }
                  onPress={() => {
                    closeDialog();
                    action.onPress?.();
                  }}
                />
              ))}
            </View>
          </Animated.View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.screen,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.overlay,
  },
  card: {
    width: "100%",
    maxWidth: 360,
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderCurve: "continuous",
    backgroundColor: colors.surfaceRaised,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairlineStrong,
  },
  copy: {
    gap: spacing.xs,
    alignSelf: "stretch",
  },
  center: {
    textAlign: "center",
  },
  actions: {
    alignSelf: "stretch",
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  destructive: {
    backgroundColor: colors.dangerSoft,
  },
});
