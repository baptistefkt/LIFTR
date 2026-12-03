import {
  createContext,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { useConvexAuth, useQuery } from "convex/react";
import type { TranslateOptions } from "i18n-js";
import { api } from "../../convex/_generated/api";
import {
  deviceLocale,
  getLocale,
  isAppLocale,
  setLocale,
  t as translate,
  type AppLocale,
} from "@/i18n";

type I18nContextValue = {
  locale: AppLocale;
  t: (scope: string, options?: TranslateOptions) => string;
};

const I18nContext = createContext<I18nContextValue>({
  locale: getLocale(),
  t: translate,
});

function resolveLocale(
  isAuthenticated: boolean,
  userLocale: string | null | undefined,
): AppLocale {
  if (isAuthenticated && isAppLocale(userLocale)) return userLocale;
  return deviceLocale();
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const user = useQuery(
    api.users.currentUser,
    isAuthenticated ? {} : "skip",
  );

  const locale = useMemo(() => {
    if (isLoading) return deviceLocale();
    return resolveLocale(isAuthenticated, user?.locale);
  }, [isAuthenticated, isLoading, user?.locale]);

  // Apply before paint so this render's t() calls use the new locale.
  // (useEffect would leave the UI stuck on the previous language until an
  // unrelated re-render — Profile often never got one.)
  if (getLocale() !== locale) {
    setLocale(locale);
  }

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      t: (scope, options) => {
        void locale;
        return translate(scope, options);
      },
    }),
    [locale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useLocale(): AppLocale {
  return useContext(I18nContext).locale;
}

export function useT() {
  return useContext(I18nContext).t;
}
