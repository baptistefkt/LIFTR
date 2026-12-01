/**
 * Dark UIs carry depth through surface tone and hairlines, not shadows.
 * `elevation` is the only shadow-like token and is reserved for floating
 * controls (e.g. the sticky bottom bar).
 */
export const elevation = {
  none: {
    shadowOpacity: 0,
    elevation: 0,
  },
  floating: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 12,
  },
} as const;
