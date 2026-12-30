import { useEffect } from "react";
import { Platform } from "react-native";
import { Stack, router, usePathname } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import {
  addNotificationResponseReceivedListener,
  clearLastNotificationResponse,
  getLastNotificationResponse,
  type Notification,
} from "expo-notifications";
import { useFonts } from "expo-font";
import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from "@expo-google-fonts/manrope";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import * as SystemUI from "expo-system-ui";
import { AppProviders } from "@/providers/app-providers";
import { LaunchProvider } from "@/providers/launch-provider";
import { DialogHost } from "@/components/dialog-host";
import { SplashOverlay } from "@/components/splash-overlay";
import { ToastHost } from "@/components/toast-host";
import { useColors } from "@/providers/theme-provider";
import { colors } from "@/theme/colors";
import { stackScreenOptions } from "@/theme/navigation";
import { warmupDb } from "@/db/client";
import { t } from "@/i18n";

void SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 0, fade: false });
void SystemUI.setBackgroundColorAsync(colors.bg);
warmupDb();

function isSessionPath(pathname: string): boolean {
  return pathname === "/session" || pathname.endsWith("/session");
}

function useNotificationObserver() {
  const pathname = usePathname();

  useEffect(() => {
    if (Platform.OS !== "ios" && Platform.OS !== "android") return;

    function redirect(notification: Notification) {
      const url = notification.request.content.data?.url;
      const kind = notification.request.content.data?.kind;
      if (kind === "session_timer" && isSessionPath(pathname)) {
        clearLastNotificationResponse();
        return;
      }
      if (typeof url === "string") {
        router.push(url as never);
        clearLastNotificationResponse();
      }
    }

    const response = getLastNotificationResponse();
    if (response?.notification) {
      redirect(response.notification);
    }

    const subscription = addNotificationResponseReceivedListener((event) => {
      redirect(event.notification);
    });

    return () => subscription.remove();
  }, [pathname]);
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });

  const fontsReady = fontsLoaded || fontError != null;
  useNotificationObserver();

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <LaunchProvider fontsReady={fontsReady}>
        <AppProviders>
          <RootNavigation />
          <ToastHost />
          <DialogHost />
        </AppProviders>
        <SplashOverlay />
      </LaunchProvider>
    </GestureHandlerRootView>
  );
}

function RootNavigation() {
  const colors = useColors();
  return (
    <Stack screenOptions={stackScreenOptions(colors)}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
      <Stack.Screen name="(app)" options={{ headerShown: false }} />
      <Stack.Screen
        name="validate-email"
        options={{ title: t("nav.validateEmail") }}
      />
      <Stack.Screen
        name="reset-password"
        options={{ title: t("nav.resetPassword") }}
      />
    </Stack>
  );
}
