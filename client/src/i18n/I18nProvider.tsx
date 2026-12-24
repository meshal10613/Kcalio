"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { TRANSLATIONS } from "@/i18n/translations";
import { AppLanguage } from "@/types/enum";

interface I18nContextValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  t: (key: string, fallback?: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  language: AppLanguage.EN,
  setLanguage: () => {},
  t: (key, fallback) => fallback ?? TRANSLATIONS[AppLanguage.EN][key] ?? key,
});

const STORAGE_KEY = "kcalio-lang";

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>(() => {
    if (typeof window === "undefined") return AppLanguage.EN;
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored === AppLanguage.BN ? AppLanguage.BN : AppLanguage.EN;
  });

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = language;
    }
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, language);
    }
  }, [language]);

  const setLanguage = useCallback((next: AppLanguage) => {
    setLanguageState(next);
  }, []);

  const t = useCallback(
    (key: string, fallback?: string) => {
      return (
        TRANSLATIONS[language]?.[key] ??
        TRANSLATIONS.en[key] ??
        fallback ??
        key
      );
    },
    [language]
  );

  return (
    <I18nContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useTranslation() {
  return useContext(I18nContext);
}
