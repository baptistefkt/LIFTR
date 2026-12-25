import { Platform } from "react-native";

/**
 * Visible tab-bar chrome above the system home indicator / nav bar.
 * Android Material 3 labeled bars are 80dp; iOS is ~49pt, with a little
 * extra room for the iOS 26 floating glass bar.
 */
export const tabBarContentHeight = Platform.OS === "android" ? 80 : 56;

const TAB_PATHS = new Set(["/home", "/programs", "/progress", "/profile"]);

export function isTabPath(pathname: string): boolean {
  return TAB_PATHS.has(pathname);
}

/** Space a tab screen must leave so the last row can scroll above the bars. */
export function tabBarOverlayInset(bottomInset: number): number {
  return tabBarContentHeight + bottomInset;
}
