"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useTranslation } from "@/i18n/I18nProvider";
import { useAppSelector } from "@/store";
import { useUpdateProfileMutation } from "@/store/api/authApi";
import { ThemePreference } from "@/types/enum";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const emptySubscribe = () => () => {};

export function AuthThemeToggler() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const { t } = useTranslation();
  const user = useAppSelector((state) => state.user.user);
  const [updateProfile] = useUpdateProfileMutation();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  function selectTheme(next: ThemePreference) {
    setTheme(next);
    if (user) {
      void updateProfile({
        name: user.name,
        dailyCalorieGoal: user.dailyCalorieGoal,
        themePreference: next,
      }).catch(() => undefined);
    }
  }

  const isDark = mounted && resolvedTheme === ThemePreference.DARK;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Toggle color theme"
          className="size-9 rounded-lg border-border/70 bg-background/80 backdrop-blur-xs"
        >
          {mounted ? (
            isDark ? (
              <Moon className="size-4 text-sky-400" aria-hidden="true" />
            ) : (
              <Sun className="size-4 text-amber-500" aria-hidden="true" />
            )
          ) : (
            <Sun className="size-4 opacity-50" aria-hidden="true" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem
          onClick={() => selectTheme(ThemePreference.LIGHT)}
          className="flex items-center justify-between"
        >
          <span className="flex items-center gap-2">
            <Sun className="size-4 text-amber-500" aria-hidden="true" />
            {t("theme.light")}
          </span>
          {mounted && theme === ThemePreference.LIGHT && (
            <span className="text-xs text-primary font-medium">{t("theme.active")}</span>
          )}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => selectTheme(ThemePreference.DARK)}
          className="flex items-center justify-between"
        >
          <span className="flex items-center gap-2">
            <Moon className="size-4 text-sky-400" aria-hidden="true" />
            {t("theme.dark")}
          </span>
          {mounted && theme === ThemePreference.DARK && (
            <span className="text-xs text-primary font-medium">{t("theme.active")}</span>
          )}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => selectTheme(ThemePreference.SYSTEM)}
          className="flex items-center justify-between"
        >
          <span className="flex items-center gap-2">
            <Monitor className="size-4 text-muted-foreground" aria-hidden="true" />
            {t("theme.system")}
          </span>
          {mounted && theme === ThemePreference.SYSTEM && (
            <span className="text-xs text-primary font-medium">{t("theme.active")}</span>
          )}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
