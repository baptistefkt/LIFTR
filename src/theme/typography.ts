/**
 * Typography tokens. Custom fonts do not honor `fontWeight`, so every weight
 * maps to its own family name (loaded in `src/app/_layout.tsx`).
 */
export const fontFamily = {
  regular: "Manrope_400Regular",
  medium: "Manrope_500Medium",
  semibold: "Manrope_600SemiBold",
  bold: "Manrope_700Bold",
  extrabold: "Manrope_800ExtraBold",
} as const;

export type FontWeightToken = keyof typeof fontFamily;

export const typography = {
  family: fontFamily,
  size: {
    eyebrow: 12,
    caption: 13,
    label: 14,
    body: 16,
    heading: 18,
    title: 22,
    headline: 28,
    largeTitle: 32,
    /** Celebration / session-complete hero between title and display. */
    hero: 48,
    display: 64,
  },
  /** Letter-spacing tightens as the size grows. */
  tracking: {
    tight: -0.8,
    snug: -0.4,
    normal: 0,
    wide: 0.8,
  },
} as const;
