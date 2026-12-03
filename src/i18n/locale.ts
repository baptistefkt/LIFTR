import { getLocales } from "expo-localization";

export const APP_LOCALES = ["en", "fr"] as const;
export type AppLocale = (typeof APP_LOCALES)[number];

export function isAppLocale(value: unknown): value is AppLocale {
  return value === "en" || value === "fr";
}

/** Map any BCP-47 / language code to a supported app locale. */
export function normalizeLocale(code: string | null | undefined): AppLocale {
  if (!code) return "en";
  const base = code.toLowerCase().split("-")[0];
  return base === "fr" ? "fr" : "en";
}

export function deviceLocale(): AppLocale {
  const code = getLocales()[0]?.languageCode;
  return normalizeLocale(code);
}
