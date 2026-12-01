/**
 * Semantic color tokens. Screens and components must import from here —
 * never hardcode hex values in UI files.
 *
 * Rules:
 * - `accent` (lime) means primary action, active state, progress or PR.
 *   It is never decoration.
 * - Icons are monochrome (`textSecondary`) unless they carry meaning.
 */
export const colors = {
  bg: "#0A0A0B",
  surface: "#141416",
  surfaceRaised: "#1C1C1F",
  surfacePressed: "#232327",
  hairline: "rgba(255, 255, 255, 0.08)",
  hairlineStrong: "rgba(255, 255, 255, 0.16)",

  text: "#F5F5F4",
  textSecondary: "#A1A1A6",
  textMuted: "#85858D",

  accent: "#C6F432",
  accentPressed: "#B3DE28",
  accentText: "#0A0A0B",
  accentSoft: "rgba(198, 244, 50, 0.12)",

  danger: "#FF5C5C",
  dangerSoft: "rgba(255, 92, 92, 0.14)",
  warning: "#FFB84D",
  warningSoft: "rgba(255, 184, 77, 0.14)",

  overlay: "rgba(0, 0, 0, 0.6)",
  white: "#FFFFFF",
  black: "#000000",
} as const;

export type ColorToken = keyof typeof colors;
