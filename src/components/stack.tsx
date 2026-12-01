import { View, type ViewProps, StyleSheet } from "react-native";
import { spacing, type SpacingToken } from "@/theme/spacing";

type Props = ViewProps & {
  gap?: SpacingToken;
  horizontal?: boolean;
};

export function Stack({
  gap = "md",
  horizontal = false,
  style,
  ...props
}: Props) {
  return (
    <View
      style={[
        horizontal ? styles.row : styles.col,
        { gap: spacing[gap] },
        style,
      ]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  col: {
    flexDirection: "column",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
});
