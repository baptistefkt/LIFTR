import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import * as SplashScreen from "expo-splash-screen";

const LAUNCH_TIMEOUT_MS = 8000;

type LocalBoot = "pending" | "ready" | "error";

type LaunchContextValue = {
  fontsReady: boolean;
  localBoot: LocalBoot;
  isLaunching: boolean;
  canReveal: boolean;
  setLocalBoot: (state: LocalBoot) => void;
  markDestinationReady: () => void;
  finishLaunch: () => void;
};

const LaunchContext = createContext<LaunchContextValue | null>(null);

type Props = {
  fontsReady: boolean;
  children: ReactNode;
};

export function LaunchProvider({ fontsReady, children }: Props) {
  const [localBoot, setLocalBoot] = useState<LocalBoot>("pending");
  const [destinationReady, setDestinationReady] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [isLaunching, setIsLaunching] = useState(true);

  const markDestinationReady = useCallback(() => {
    setDestinationReady(true);
  }, []);

  const finishLaunch = useCallback(() => {
    setIsLaunching(false);
    void SplashScreen.hideAsync();
  }, []);

  const localSettled = localBoot !== "pending";
  const canReveal =
    timedOut || (fontsReady && localSettled && destinationReady);

  useEffect(() => {
    const timer = setTimeout(() => setTimedOut(true), LAUNCH_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, []);

  const value = useMemo<LaunchContextValue>(
    () => ({
      fontsReady,
      localBoot,
      isLaunching,
      canReveal,
      setLocalBoot,
      markDestinationReady,
      finishLaunch,
    }),
    [
      fontsReady,
      localBoot,
      isLaunching,
      canReveal,
      markDestinationReady,
      finishLaunch,
    ],
  );

  return (
    <LaunchContext.Provider value={value}>{children}</LaunchContext.Provider>
  );
}

export function useLaunch(): LaunchContextValue {
  const ctx = useContext(LaunchContext);
  if (!ctx) {
    throw new Error("useLaunch must be used within LaunchProvider");
  }
  return ctx;
}

/** Call when the first real screen for this launch is painted. */
export function useMarkLaunchReady(ready: boolean) {
  const { markDestinationReady } = useLaunch();

  useEffect(() => {
    if (ready) markDestinationReady();
  }, [markDestinationReady, ready]);
}
