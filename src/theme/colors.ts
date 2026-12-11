/**
 * Semantic color tokens. Screens and components must import from here —
 * never hardcode hex values in UI files.
 *
 * Prefer `useColors()` from the theme provider so values follow light/dark.
 * The `colors` export is the dark palette alias for rare static fallbacks.
 *
 * Rules:
 * - `accent` means primary action, **selected/active** state, progress
 *   or PR. Selected chips, segmented tabs, switches (default), and choice
 *   cards all use accent — never a one-off white/inverted fill.
 * - Soft rims (`accentBorder` / `warningBorder` / `dangerBorder`) edge
 *   living surfaces — active cards, today markers, accent wells. Prefer
 *   hairline width; the tint does the work, not a thick stroke.
 * - Semantic tones (`warning`, `danger`) are for meaning, not decoration
 *   (e.g. a pain-flag switch).
 * - Icons are monochrome (`textSecondary`) unless they carry meaning.
 * - Prefer **one** accent signal per card (rim *or* glyph *or* number).
 */

export const darkColors = {
  bg: "#16171B",
  surface: "#202228",
  surfaceRaised: "#2A2C33",
  surfacePressed: "#33363E",
  hairline: "rgba(255, 255, 255, 0.11)",
  hairlineStrong: "rgba(255, 255, 255, 0.22)",

  text: "#FAFAF9",
  textSecondary: "#B8B9C0",
  textMuted: "#9496A0",

  accent: "#C6F432",
  accentPressed: "#B3DE28",
  accentText: "#16171B",
  accentSoft: "rgba(198, 244, 50, 0.12)",
  accentBorder: "rgba(198, 244, 50, 0.38)",

  danger: "#FF5C5C",
  dangerSoft: "rgba(255, 92, 92, 0.14)",
  dangerBorder: "rgba(255, 92, 92, 0.38)",
  warning: "#FFB84D",
  warningSoft: "rgba(255, 184, 77, 0.14)",
  warningBorder: "rgba(255, 184, 77, 0.38)",

  overlay: "rgba(0, 0, 0, 0.6)",
  white: "#FFFFFF",
  black: "#000000",
} as const;

/** Warm stone + olive-lime — darker accent so fills and labels stay readable. */
export const lightColors = {
  bg: "#F3F4EF",
  surface: "#FFFFFF",
  surfaceRaised: "#E8EBE3",
  surfacePressed: "#DCE0D6",
  hairline: "rgba(26, 28, 24, 0.1)",
  hairlineStrong: "rgba(26, 28, 24, 0.18)",

  text: "#1A1C18",
  textSecondary: "#5C6358",
  textMuted: "#7A8274",

  accent: "#5E7C12",
  accentPressed: "#4E6810",
  accentText: "#FFFFFF",
  accentSoft: "rgba(94, 124, 18, 0.12)",
  accentBorder: "rgba(94, 124, 18, 0.35)",

  danger: "#E5484D",
  dangerSoft: "rgba(229, 72, 77, 0.12)",
  dangerBorder: "rgba(229, 72, 77, 0.35)",
  warning: "#D97706",
  warningSoft: "rgba(217, 119, 6, 0.12)",
  warningBorder: "rgba(217, 119, 6, 0.35)",

  overlay: "rgba(0, 0, 0, 0.45)",
  white: "#FFFFFF",
  black: "#000000",
} as const;

export const palettes = {
  dark: darkColors,
  light: lightColors,
} as const;

export type ThemeScheme = keyof typeof palettes;
export type ColorTokens = (typeof palettes)[ThemeScheme];
export type ColorToken = keyof ColorTokens;

/** Dark palette alias — prefer `useColors()` in UI. */
export const colors: ColorTokens = darkColors;
