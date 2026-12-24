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

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>(AppLanguage.EN);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = AppLanguage.EN;
    }
  }, []);

  const setLanguage = useCallback(() => {
    setLanguageState(AppLanguage.EN);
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
