/**
 * Semantic color tokens. Screens and components must import from here —
 * never hardcode hex values in UI files.
 *
 * Prefer `useColors()` from the theme provider. The `colors` export is the
 * same dark palette for rare static fallbacks.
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
export const colors = {
  bg: "#16171B",
  /** Translucent tab-bar fill so content can scroll underneath. */
  tabBar: "rgba(22, 23, 27, 0.82)",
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

export type ColorTokens = typeof colors;
export type ColorToken = keyof ColorTokens;
