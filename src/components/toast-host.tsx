import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { usePathname } from "expo-router";
import Animated, { FadeInDown, FadeOutDown } from "react-native-reanimated";
import {
  initialWindowMetrics,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Icon, icons } from "@/components/icon";
import { Text } from "@/components/text";
import {
  dismissToast,
  getCurrentToast,
  getDefaultToastDurationMs,
  subscribeToast,
  type ToastTone,
} from "@/lib/toast";
import { useColors, type ColorTokens } from "@/providers/theme-provider";
import {
  isTabPath,
  tabBarContentHeight,
  useThemedStyles,
  motion,
  radius,
  spacing,
} from "@/theme";

function toneBorder(colors: ColorTokens): Record<ToastTone, string> {
  return {
    neutral: colors.hairlineStrong,
    accent: colors.accentBorder,
    warning: colors.warningBorder,
    danger: colors.dangerBorder,
  };
}

const TONE_ICON: Record<ToastTone, "default" | "accent" | "warning" | "danger"> =
  {
    neutral: "default",
    accent: "accent",
    warning: "warning",
    danger: "danger",
  };

/** Renders toasts requested through `showToast`. Mount once at the root. */
export function ToastHost() {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const borders = useMemo(() => toneBorder(colors), [colors]);
  const toast = useSyncExternalStore(
    subscribeToast,
    getCurrentToast,
    getCurrentToast,
  );
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const bottomInset = Math.max(
    insets.bottom,
    initialWindowMetrics?.insets.bottom ?? 0,
  );
  const tabClearance = isTabPath(pathname) ? tabBarContentHeight : 0;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (!toast) return;

    const duration = toast.durationMs ?? getDefaultToastDurationMs();
    timerRef.current = setTimeout(() => {
      dismissToast();
    }, duration);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [toast]);

  if (!toast) return null;

  const tone = toast.tone ?? "neutral";

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.root,
        { paddingBottom: bottomInset + tabClearance + spacing.md },
      ]}
    >
      <Animated.View
        key={toast.message}
        entering={FadeInDown.duration(motion.normal)}
        exiting={FadeOutDown.duration(motion.fast)}
        style={styles.toastWrap}
      >
        <Pressable
          accessibilityRole="alert"
          onPress={dismissToast}
          style={[styles.toast, { borderColor: borders[tone] }]}
        >
          <Icon
            name={icons.checkCircle}
            size={18}
            tone={TONE_ICON[tone]}
          />
          <Text variant="bodySecondary" style={styles.message} numberOfLines={3}>
            {toast.message}
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

function createStyles(colors: ColorTokens) {
  return {
    root: {
      ...StyleSheet.absoluteFill,
      justifyContent: "flex-end" as const,
      paddingHorizontal: spacing.screen,
      zIndex: 50,
    },
    toastWrap: {
      alignSelf: "stretch" as const,
    },
    toast: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      gap: spacing.sm,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm + 2,
      borderRadius: radius.lg,
      borderCurve: "continuous" as const,
      backgroundColor: colors.surfaceRaised,
      borderWidth: StyleSheet.hairlineWidth,
    },
    message: {
      flex: 1,
      color: colors.text,
    },
  };
}