/* Sheet open/close mutates Reanimated shared values and mounts via effect. */
/* eslint-disable react-hooks/immutability, react-hooks/set-state-in-effect */
import { useEffect, useState, type ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import {
  initialWindowMetrics,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useT } from "@/providers/i18n-provider";
import { type ColorTokens } from "@/providers/theme-provider";
import { useThemedStyles, motion, radius, spacing } from "@/theme";

type Props = {
  visible: boolean;
  onDismiss: () => void;
  children: ReactNode;
  /**
   * `fit` sizes to content, `half` caps at half the screen,
   * `full` opens near full height (use for sheets with a text field so the
   * keyboard never covers the actions).
   */
  size?: "fit" | "half" | "full";
};

const OPEN_SPRING = { damping: 28, stiffness: 320, mass: 0.85 };
const CLOSE_MS = motion.normal;

/**
 * App bottom sheet. Implemented with RN Modal so React Native controls keep
 * working touches and we own the home-indicator padding — @expo/ui BottomSheet
 * presents RN children in a separate window where both break down.
 */
export function Sheet({
  visible,
  onDismiss,
  children,
  size = "half",
}: Props) {
  const t = useT();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [mounted, setMounted] = useState(visible);

  const translateY = useSharedValue(height);
  const backdrop = useSharedValue(0);

  const bottomInset = Math.max(
    insets.bottom,
    initialWindowMetrics?.insets.bottom ?? 0,
  );
  const maxHeight =
    size === "full" ? height * 0.92 : size === "half" ? height * 0.55 : undefined;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      return;
    }
    if (!mounted) return;
    backdrop.value = withTiming(0, { duration: CLOSE_MS });
    translateY.value = withTiming(height, { duration: CLOSE_MS }, (finished) => {
      if (finished) runOnJS(setMounted)(false);
    });
  }, [visible, mounted, height, backdrop, translateY]);

  useEffect(() => {
    if (!mounted || !visible) return;
    // Start off-screen, then spring up — avoids the one-frame flash at rest
    // that layout entering animations show inside a Modal.
    translateY.value = height;
    backdrop.value = 0;
    translateY.value = withSpring(0, OPEN_SPRING);
    backdrop.value = withTiming(1, { duration: motion.fast });
  }, [mounted, visible, height, translateY, backdrop]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdrop.value,
  }));

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!mounted) return null;

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onDismiss}
    >
      <View style={styles.root}>
        <Animated.View
          style={[StyleSheet.absoluteFill, backdropStyle]}
          pointerEvents="box-none"
        >
          <Pressable
            accessibilityLabel={t("common.dismiss")}
            style={styles.backdrop}
            onPress={onDismiss}
          />
        </Animated.View>

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.shrink}
          pointerEvents="box-none"
        >
          <Animated.View
            style={[
              styles.sheet,
              {
                maxHeight,
                paddingBottom: spacing.lg + bottomInset,
              },
              size === "full" && { minHeight: height * 0.7 },
              sheetStyle,
            ]}
          >
            <View style={styles.handle} accessibilityElementsHidden />
            <View style={styles.body}>{children}</View>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

function createStyles(colors: ColorTokens) {
  return {
    root: {
      flex: 1,
      justifyContent: "flex-end" as const,
    },
    backdrop: {
      ...StyleSheet.absoluteFill,
      backgroundColor: colors.overlay,
    },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      borderCurve: "continuous" as const,
      paddingTop: spacing.sm,
      paddingHorizontal: spacing.screen,
      gap: spacing.md,
      flexShrink: 1,
    },
    handle: {
      alignSelf: "center" as const,
      width: 36,
      height: 5,
      borderRadius: radius.full,
      backgroundColor: colors.hairlineStrong,
      marginBottom: spacing.xxs,
    },
    // Lets a ScrollView child scroll once the content is taller than the sheet.
    body: {
      gap: spacing.md,
      flexShrink: 1,
    },
    shrink: {
      flexShrink: 1,
    },
  };
}