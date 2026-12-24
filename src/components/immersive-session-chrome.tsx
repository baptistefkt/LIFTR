import { useEffect, useState } from "react";
import { AppState, Platform } from "react-native";
import { NavigationBar } from "expo-navigation-bar";
import { useSetImmersiveChrome } from "@/providers/immersive-provider";

/**
 * Hide the Android navigation bar while this component is mounted (the active
 * session). A swipe from the bottom edge reveals it only temporarily
 * (`BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE` in expo-navigation-bar). The bar is
 * restored on unmount and while the app is backgrounded.
 */
export function ImmersiveSessionChrome() {
  const setImmersive = useSetImmersiveChrome();
  const [appActive, setAppActive] = useState(
    AppState.currentState === "active",
  );
  const hideBar = Platform.OS === "android" && appActive;

  useEffect(() => {
    const sub = AppState.addEventListener("change", (status) => {
      setAppActive(status === "active");
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    setImmersive(hideBar);
    return () => setImmersive(false);
  }, [hideBar, setImmersive]);

  if (Platform.OS !== "android") {
    return null;
  }

  return <NavigationBar hidden={hideBar} />;
}
