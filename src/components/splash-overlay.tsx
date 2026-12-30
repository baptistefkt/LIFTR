import { useCallback, useEffect, useRef } from "react";
import { Image, StyleSheet } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useLaunch } from "@/providers/launch-provider";
import { colors } from "@/theme/colors";
import { motion } from "@/theme";

/** Must match `expo-splash-screen` `imageWidth` in app.json. */
const SPLASH_IMAGE_WIDTH = 240;
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/**
 * Continues the native splash in JS so the hide can fade on every platform.
 * Native splash is dropped as soon as this overlay has painted the same frame.
 */
export function SplashOverlay() {
  const { canReveal, isLaunching, finishLaunch } = useLaunch();
  const reduced = useReducedMotion();
  const nativeHidden = useRef(false);
  const exitStarted = useRef(false);
  const opacity = useSharedValue(1);
  const scale = useSharedValue(1);

  const hideNativeSplash = useCallback(() => {
    if (nativeHidden.current) return;
    nativeHidden.current = true;
    SplashScreen.hide();
  }, []);

  useEffect(() => {
    SplashScreen.setOptions({ duration: 0, fade: false });
  }, []);

  useEffect(() => {
    if (!canReveal || !isLaunching || exitStarted.current) return;
    exitStarted.current = true;

    hideNativeSplash();

    const duration = reduced ? motion.fast : motion.normal;
    opacity.set(
      withTiming(0, { duration, easing: EASE_OUT }, () => {
        scheduleOnRN(finishLaunch);
      }),
    );
    if (!reduced) {
      scale.set(withTiming(1.04, { duration, easing: EASE_OUT }));
    }
  }, [
    canReveal,
    finishLaunch,
    hideNativeSplash,
    isLaunching,
    opacity,
    reduced,
    scale,
  ]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
  }));
  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  if (!isLaunching) return null;

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={hideNativeSplash}
      pointerEvents={canReveal ? "none" : "auto"}
      style={[styles.overlay, overlayStyle]}
    >
      <Animated.View style={logoStyle}>
        <Image
          source={require("../../assets/splash-icon.png")}
          resizeMode="contain"
          style={styles.logo}
        />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg,
    zIndex: 100,
  },
  logo: {
    width: SPLASH_IMAGE_WIDTH,
    height: SPLASH_IMAGE_WIDTH,
  },
});
