import { useSyncExternalStore } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import {
  initialWindowMetrics,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useBottomSafeInset } from "@/hooks/use-bottom-safe-inset";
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
import { t } from "@/i18n";
import { type ColorTokens } from "@/providers/theme-provider";
import { useThemedStyles, radius, spacing } from "@/theme";

const MODAL_CLOSE_MS = 350;

/** Renders the dialog requested through `showDialog`. Mount once at the root. */
export function DialogHost() {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const bottomInset = useBottomSafeInset();
  const topInset = Math.max(
    insets.top,
    initialWindowMetrics?.insets.top ?? 0,
  );
  const dialog = useSyncExternalStore(
    subscribeDialog,
    getCurrentDialog,
    getCurrentDialog,
  );

  const dismiss = () => {
    const current = getCurrentDialog();
    closeDialog();
    if (current?.onDismiss) setTimeout(current.onDismiss, MODAL_CLOSE_MS);
  };

  const defaultActions: DialogAction[] = [
    { label: t("common.gotIt"), variant: "primary" },
  ];
  const actions = dialog?.actions ?? defaultActions;
  // A filled red button only makes sense when destructive *is* the main choice
  // ("Delete? Delete / Cancel"). Next to a safe primary action it drops to red
  // text, so the dialog reads: recommended (filled) > alternative > discard.
  const hasSafeAction = actions.some(
    (action) => action.variant === "primary" || action.variant === "secondary",
  );

  return (
    <Modal
      visible={dialog != null}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={dismiss}
    >
      <View
        style={[
          styles.root,
          {
            paddingTop: spacing.screen + topInset,
            paddingBottom: spacing.screen + bottomInset,
          },
        ]}
      >
        <Pressable
          accessibilityLabel={t("common.dismiss")}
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
                    action.variant === "destructive"
                      ? hasSafeAction
                        ? styles.destructiveQuiet
                        : styles.destructive
                      : undefined
                  }
                  onPress={() => {
                    closeDialog();
                    // Let the modal finish dismissing before the action runs;
                    // navigating mid-dismiss can leave it stuck on screen.
                    if (action.onPress) {
                      setTimeout(action.onPress, MODAL_CLOSE_MS);
                    }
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

function createStyles(colors: ColorTokens) {
  return {
    root: {
      flex: 1,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      padding: spacing.screen,
    },
    backdrop: {
      ...StyleSheet.absoluteFill,
      backgroundColor: colors.overlay,
    },
    card: {
      width: "100%",
      maxWidth: 360,
      alignItems: "center" as const,
      gap: spacing.md,
      padding: spacing.lg,
      borderRadius: radius.xl,
      borderCurve: "continuous" as const,
      backgroundColor: colors.surfaceRaised,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.hairlineStrong,
    },
    copy: {
      gap: spacing.xs,
      alignSelf: "stretch" as const,
    },
    center: {
      textAlign: "center" as const,
    },
    actions: {
      alignSelf: "stretch" as const,
      gap: spacing.sm,
      marginTop: spacing.sm,
    },
    destructive: {
      backgroundColor: colors.dangerSoft,
    },
    // Plain red text, set apart from the safe actions above it.
    destructiveQuiet: {
      marginTop: spacing.xs,
    },
  };
}