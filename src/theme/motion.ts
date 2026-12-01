export const motion = {
  fast: 150,
  normal: 250,
  slow: 400,
  /** Spring used for press feedback. */
  pressSpring: { damping: 18, stiffness: 320, mass: 0.6 },
  pressScale: 0.97,
} as const;
