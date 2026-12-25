import {
  Platform,
  ScrollView,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import type { ReactNode } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomBar } from "@/components/bottom-bar";
import { useBottomSafeInset } from "@/hooks/use-bottom-safe-inset";
import { useImmersiveChrome } from "@/providers/immersive-provider";
import { type ColorTokens } from "@/providers/theme-provider";
import { tabBarOverlayInset, useThemedStyles, spacing } from "@/theme";

type Props = {
  children: ReactNode;
  scroll?: boolean;
  /** Freeze scrolling temporarily, e.g. while dragging a row. */
  scrollEnabled?: boolean;
  padded?: boolean;
  /** Pad for the notch and home indicator when there is no navigation header. */
  safe?: boolean;
  /**
   * Pad the status bar / notch. Use on native-tab screens (no stack header).
   * Tab content draws behind the translucent tab bar, so the bottom inset
   * also clears the tab bar plus the system home indicator / nav bar.
   */
  safeTop?: boolean;
  /** Sticky CTA area pinned in the thumb zone; owns the bottom inset. */
  footer?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function Screen({
  children,
  scroll = true,
  scrollEnabled = true,
  padded = true,
  safe = false,
  safeTop = false,
  footer,
  style,
}: Props) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const immersive = useImmersiveChrome();
  const bottomInset = useBottomSafeInset();
  const hasFooter = footer != null;
  const tabOverlay = tabBarOverlayInset(bottomInset);
  // Android immersive workouts drop the nav-bar inset; keep cutout padding.
  const androidImmersive = immersive && Platform.OS === "android";
  const paddingStyle = {
    paddingTop:
      (safe || safeTop ? insets.top : 0) + (padded ? spacing.md : 0),
    paddingBottom:
      (safe && !hasFooter ? bottomInset : 0) +
      (safeTop && !hasFooter ? tabOverlay : 0) +
      (!safe && !safeTop && !hasFooter && Platform.OS === "android"
        ? bottomInset
        : 0) +
      (padded ? spacing.lg : 0),
    paddingHorizontal: padded ? spacing.screen : 0,
    paddingLeft:
      (padded ? spacing.screen : 0) + (androidImmersive ? insets.left : 0),
    paddingRight:
      (padded ? spacing.screen : 0) + (androidImmersive ? insets.right : 0),
    gap: padded ? spacing.md : 0,
  };

  const body = scroll ? (
    <ScrollView
      contentInsetAdjustmentBehavior={safe || safeTop ? "never" : "automatic"}
      automaticallyAdjustKeyboardInsets
      scrollEnabled={scrollEnabled}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      style={styles.flex}
      contentContainerStyle={[paddingStyle, style]}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, paddingStyle, style]}>{children}</View>
  );

  if (!hasFooter) {
    return <View style={styles.root}>{body}</View>;
  }

  return (
    <View style={styles.root}>
      {body}
      {/* Tab roots draw behind the tab bar; the footer must clear it too. */}
      <BottomBar edge={safeTop ? "tabs" : "stack"}>{footer}</BottomBar>
    </View>
  );
}

function createStyles(colors: ColorTokens) {
  return {
    root: {
      flex: 1,
      backgroundColor: colors.bg,
    },
    flex: {
      flex: 1,
    },
  };
}
