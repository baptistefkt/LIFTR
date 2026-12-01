import {
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import type { ReactNode } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/theme";

type Props = {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  /** Pad for the notch and home indicator when there is no navigation header. */
  safe?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Screen({
  children,
  scroll = true,
  padded = true,
  safe = false,
  style,
}: Props) {
  const insets = useSafeAreaInsets();
  const paddingStyle = {
    paddingTop: (safe ? insets.top : 0) + (padded ? spacing.md : 0),
    paddingBottom: (safe ? insets.bottom : 0) + (padded ? spacing.md : 0),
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
