import { Platform } from "react-native";
import {
  initialWindowMetrics,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useImmersiveChrome } from "@/providers/immersive-provider";

/**
 * Bottom inset for chrome that must clear the system bars.
 * During Android immersive workouts the live inset is used so leftover
 * navigation-bar padding disappears once the bar hides.
 */
export function useBottomSafeInset(): number {
  const immersive = useImmersiveChrome();
  const insets = useSafeAreaInsets();
  if (immersive && Platform.OS === "android") {
    return insets.bottom;
  }
  return Math.max(insets.bottom, initialWindowMetrics?.insets.bottom ?? 0);
}
