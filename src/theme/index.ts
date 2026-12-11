import { colors } from "./colors";
import { spacing, sectionGap, touchTarget } from "./spacing";
import { typography } from "./typography";
import { radius } from "./radius";
import { elevation } from "./shadows";
import { motion } from "./motion";

export {
  colors,
  darkColors,
  lightColors,
  palettes,
  type ColorTokens,
  type ColorToken,
  type ThemeScheme,
} from "./colors";
export { useThemedStyles } from "./use-themed-styles";
export {
  spacing,
  sectionGap,
  touchTarget,
  typography,
  radius,
  elevation,
  motion,
};

export const theme = {
  colors,
  spacing,
  typography,
  radius,
  elevation,
  motion,
} as const;
