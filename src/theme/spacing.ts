/** 4-point spacing scale. Use these tokens instead of raw numbers. */
export const spacing = {
  none: 0,
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  screen: 20,
  lg: 24,
  xl: 32,
  xxl: 40,
  xxxl: 48,
  huge: 64,
} as const;

export type SpacingToken = keyof typeof spacing;

/** Vertical rhythm between major screen sections. */
export const sectionGap = 32;

/** Minimum touch target (HIG / Material). */
export const touchTarget = 44;
