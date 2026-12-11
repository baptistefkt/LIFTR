import {
  Platform,
  ScrollView,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import type { ReactNode } from "react";
import {
  initialWindowMetrics,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { BottomBar } from "@/components/bottom-bar";
import { type ColorTokens } from "@/providers/theme-provider";
import { useThemedStyles, spacing } from "@/theme";

type Props = {
  children: ReactNode;
  scroll?: boolean;
  /** Freeze scrolling temporarily, e.g. while dragging a row. */
  scrollEnabled?: boolean;
  padded?: boolean;
  /** Pad for the notch and home indicator when there is no navigation header. */
  safe?: boolean;
  /**
   * Pad the status bar / notch. Use on Android native-tab screens (no stack
   * header). Native tabs already apply the bottom inset on Android.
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
  const bottomInset = Math.max(
    insets.bottom,
    initialWindowMetrics?.insets.bottom ?? 0,
  );
  const hasFooter = footer != null;
  const paddingStyle = {
    paddingTop:
      (safe || safeTop ? insets.top : 0) + (padded ? spacing.md : 0),
    // Full-screen/safe layouts own the home indicator. Native tab scenes already
    // get a bottom SafeAreaView on Android, so they only need content spacing.
    // Stack screens with a header: iOS adjusts the scroll inset automatically,
    // Android (edge-to-edge) does not, so content ran under the nav bar.
    paddingBottom:
      (safe && !hasFooter ? bottomInset : 0) +
      (!safe && !safeTop && !hasFooter && Platform.OS === "android"
        ? bottomInset
        : 0) +
      (padded ? spacing.lg : 0),
    paddingHorizontal: padded ? spacing.screen : 0,
    gap: padded ? spacing.md : 0,
  };

  const body = scroll ? (
    <ScrollView
      contentInsetAdjustmentBehavior={safe ? "never" : "automatic"}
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
      {/* Tab roots use safeTop; NativeTabs already clear the home indicator. */}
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