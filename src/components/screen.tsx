import {
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import type { ReactNode } from "react";
import {
  initialWindowMetrics,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { colors, spacing } from "@/theme";

type Props = {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  /** Pad for the notch and home indicator when there is no navigation header. */
  safe?: boolean;
  /**
   * Pad the status bar / notch. Use on Android native-tab screens (no stack
   * header). Native tabs already apply the bottom inset on Android.
   */
  safeTop?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Screen({
  children,
  scroll = true,
  padded = true,
  safe = false,
  safeTop = false,
  style,
}: Props) {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(
    insets.bottom,
    initialWindowMetrics?.insets.bottom ?? 0,
  );
  const paddingStyle = {
    paddingTop:
      (safe || safeTop ? insets.top : 0) + (padded ? spacing.md : 0),
    // Full-screen/safe layouts own the home indicator. Native tab scenes already
    // get a bottom SafeAreaView on Android, so they only need content spacing.
    paddingBottom: (safe ? bottomInset : 0) + (padded ? spacing.lg : 0),
    paddingHorizontal: padded ? spacing.md : 0,
    gap: padded ? spacing.md : 0,
  };

  if (scroll) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior={safe ? "never" : "automatic"}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        style={styles.root}
        contentContainerStyle={[paddingStyle, style]}
      >
        {children}
      </ScrollView>
    );
  }

  return (
    <View style={[styles.root, paddingStyle, style]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
});
