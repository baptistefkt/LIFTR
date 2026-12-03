import { I18n, type TranslateOptions } from "i18n-js";
import en from "./en";
import fr from "./fr";
import { deviceLocale, type AppLocale } from "./locale";

export type { AppLocale } from "./locale";
export {
  APP_LOCALES,
  deviceLocale,
  isAppLocale,
  normalizeLocale,
} from "./locale";
export { librarySlug } from "./slug";
export {
  equipmentDisplayName,
  exerciseDisplayName,
  muscleDisplayName,
  progressionReasonCode,
  progressionReasonText,
} from "./display";

const i18n = new I18n({ en, fr });
i18n.enableFallback = true;
i18n.defaultLocale = "en";
i18n.locale = deviceLocale();

export function getLocale(): AppLocale {
  return i18n.locale === "fr" ? "fr" : "en";
}

export function setLocale(locale: AppLocale) {
  i18n.locale = locale;
}

/** Translate using the current app locale (safe outside React). */
export function t(scope: string, options?: TranslateOptions): string {
  return i18n.t(scope, options);
}

export { i18n };
