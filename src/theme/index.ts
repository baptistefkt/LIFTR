import { colors } from "./colors";
import { spacing, sectionGap, touchTarget } from "./spacing";
import { typography } from "./typography";
import { radius } from "./radius";
import { elevation } from "./shadows";
import { motion } from "./motion";
import { tabBarContentHeight } from "./tab-bar";

export {
  colors,
  type ColorTokens,
  type ColorToken,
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
  tabBarContentHeight,
};
export { isTabPath, tabBarOverlayInset } from "./tab-bar";

export const theme = {
  colors,
  spacing,
  typography,
  radius,
  elevation,
  motion,
  tabBarContentHeight,
} as const;
