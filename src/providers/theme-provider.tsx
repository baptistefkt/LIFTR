import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useColorScheme } from "react-native";
import { StatusBar } from "expo-status-bar";
import {
  getAppearancePreference,
  setAppearancePreference as persistAppearancePreference,
  type AppearancePreference,
} from "@/lib/preferences";
import {
  palettes,
  type ColorTokens,
  type ThemeScheme,
} from "@/theme/colors";

type ThemeContextValue = {
  colors: ColorTokens;
  /** Resolved light/dark after applying the appearance preference. */
  scheme: ThemeScheme;
  preference: AppearancePreference;
  setPreference: (preference: AppearancePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

type Props = {
  children: ReactNode;
};

export function ThemeProvider({ children }: Props) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] =
    useState<AppearancePreference>("system");

  useEffect(() => {
    let alive = true;
    void getAppearancePreference().then((value) => {
      if (alive) setPreferenceState(value);
    });
    return () => {
      alive = false;
    };
  }, []);

  const setPreference = useCallback((next: AppearancePreference) => {
    setPreferenceState(next);
    void persistAppearancePreference(next);
  }, []);

  const scheme: ThemeScheme =
    preference === "system"
      ? systemScheme === "light"
        ? "light"
        : "dark"
      : preference;

  const colors = palettes[scheme];

  const value = useMemo(
    () => ({
      colors,
      scheme,
      preference,
      setPreference,
    }),
    [colors, scheme, preference, setPreference],
  );

  return (
    <ThemeContext.Provider value={value}>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      {children}
    </ThemeContext.Provider>
  );
}

function useThemeContext(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useColors/useTheme must be used within ThemeProvider");
  }
  return ctx;
}

export function useColors(): ColorTokens {
  return useThemeContext().colors;
}

export function useThemeScheme(): ThemeScheme {
  return useThemeContext().scheme;
}

export function useAppearancePreference(): {
  preference: AppearancePreference;
  setPreference: (preference: AppearancePreference) => void;
  scheme: ThemeScheme;
} {
  const { preference, setPreference, scheme } = useThemeContext();
  return { preference, setPreference, scheme };
}

export type { ColorTokens, ThemeScheme, AppearancePreference };
