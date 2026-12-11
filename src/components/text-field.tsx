import { useState, type ReactNode } from "react";
import { TextInput, type TextInputProps, View } from "react-native";
import { Text } from "@/components/text";
import { useColors, type ColorTokens } from "@/providers/theme-provider";
import { useThemedStyles, radius, spacing, typography } from "@/theme";

type Props = TextInputProps & {
  label: string;
  error?: string | null;
  hint?: string;
  /** Element shown inside the field on the right (e.g. show/hide password). */
  trailing?: ReactNode;
};

export function TextField({
  label,
  error,
  hint,
  trailing,
  style,
  onFocus,
  onBlur,
  ...props
}: Props) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.wrap}>
      <Text variant="label">{label}</Text>
      <View
        style={[
          styles.field,
          focused && styles.focused,
          !!error && styles.errored,
        ]}
      >
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.accent}
          cursorColor={colors.accent}
          keyboardAppearance="dark"
          style={[styles.input, style]}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          {...props}
        />
        {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
      </View>
      {error ? (
        <Text variant="caption" style={styles.error}>
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption">{hint}</Text>
      ) : null}
    </View>
  );
}

function createStyles(colors: ColorTokens) {
  return {
    wrap: {
      gap: spacing.xs,
    },
    field: {
      minHeight: 52,
      flexDirection: "row" as const,
      alignItems: "center" as const,
      borderRadius: radius.md,
      borderCurve: "continuous" as const,
      borderWidth: 1.5,
      borderColor: "transparent",
      backgroundColor: colors.surfaceRaised,
      paddingHorizontal: spacing.md,
    },
    focused: {
      borderColor: colors.accent,
    },
    errored: {
      borderColor: colors.danger,
    },
    input: {
      flex: 1,
      minHeight: 52,
      color: colors.text,
      fontFamily: typography.family.medium,
      fontSize: typography.size.body,
      paddingVertical: 0,
    },
    trailing: {
      marginLeft: spacing.xs,
    },
    error: {
      color: colors.danger,
    },
  };
}