"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { useStore } from "react-redux";
import { useTranslation } from "@/i18n/I18nProvider";
import { useAppDispatch, useAppSelector, type AppDispatch, type RootState } from "@/store";
import { useGetProfileQuery } from "@/store/api/authApi";
import { setUser } from "@/store/userSlice";
import { AppLanguage, ThemePreference } from "@/types/enum";
import type { UserProfile } from "@/types/user";

export function UserInitializer({
  initialUser,
}: {
  initialUser?: UserProfile | null;
}) {
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const { setTheme } = useTheme();
  const { setLanguage } = useTranslation();
  const activeUser = useAppSelector((state) => state.user.user);

  // Hydrate Redux user synchronously before sibling children render
  useState(() => {
    if (initialUser) {
      const appDispatch = store.dispatch as AppDispatch;
      if (!store.getState().user.user) {
        appDispatch(setUser(initialUser));
      }
    }
    return true;
  });

  // Fetch full profile (with streaks & badges) in the background and stay subscribed
  useGetProfileQuery(undefined);

  useEffect(() => {
    if (initialUser) {
      dispatch(setUser(initialUser));
    }
  }, [dispatch, initialUser]);

  const prefLang = activeUser?.preferredLanguage ?? initialUser?.preferredLanguage;
  const prefTheme = activeUser?.themePreference ?? initialUser?.themePreference;

  useEffect(() => {
    if (prefLang === AppLanguage.EN || prefLang === AppLanguage.BN) {
      setLanguage(prefLang);
    }
  }, [prefLang, setLanguage]);

  useEffect(() => {
    if (
      prefTheme === ThemePreference.LIGHT ||
      prefTheme === ThemePreference.DARK ||
      prefTheme === ThemePreference.SYSTEM
    ) {
      setTheme(prefTheme);
    }
  }, [prefTheme, setTheme]);

  return null;
}
