/**
 * Semantic color tokens. Screens and components must import from here —
 * never hardcode hex values in UI files.
 */
export const colors = {
  bg: "#0B1220",
  bgElevated: "#121A2B",
  bgMuted: "#1A2438",
  border: "#2A3650",
  text: "#F4F7FB",
  textSecondary: "#A7B4CC",
  textMuted: "#7B8AA5",
  primary: "#3DDC97",
  primaryPressed: "#2FB87E",
  primaryText: "#04140E",
  danger: "#FF6B6B",
  warning: "#F4B860",
  success: "#3DDC97",
  overlay: "rgba(4, 10, 20, 0.72)",
  white: "#FFFFFF",
  black: "#000000",
} as const;

export type ColorToken = keyof typeof colors;
