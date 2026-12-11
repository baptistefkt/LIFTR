import { useMemo } from "react";
import { StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from "react-native";
import { useColors, type ColorTokens } from "@/providers/theme-provider";

export type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };

type LooseStyles = Record<string, ViewStyle | TextStyle | ImageStyle>;

/**
 * Build a StyleSheet from the active palette. Pass a **module-level** factory
 * so the only reactive dependency is `colors`.
 */
export function useThemedStyles<T extends LooseStyles>(
  factory: (colors: ColorTokens) => T,
): T {
  const colors = useColors();
  return useMemo(
    () => StyleSheet.create(factory(colors) as LooseStyles) as T,
    [colors, factory],
  );
}