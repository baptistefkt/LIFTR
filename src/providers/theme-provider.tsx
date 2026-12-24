import {
  createContext,
  useContext,
  type ReactNode,
} from "react";
import { Platform } from "react-native";
import { StatusBar } from "expo-status-bar";
import { NavigationBar } from "expo-navigation-bar";
import { colors, type ColorTokens } from "@/theme/colors";

const ThemeContext = createContext<ColorTokens | null>(null);

type Props = {
  children: ReactNode;
};

export function ThemeProvider({ children }: Props) {
  return (
    <ThemeContext.Provider value={colors}>
      <StatusBar style="light" />
      {Platform.OS === "android" ? (
        <NavigationBar style="light" hidden={false} />
      ) : null}
      {children}
    </ThemeContext.Provider>
  );
}

export function useColors(): ColorTokens {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useColors must be used within ThemeProvider");
  }
  return ctx;
}

export type { ColorTokens };
