"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useTranslation } from "@/i18n/I18nProvider";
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
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  function selectTheme(next: ThemePreference) {
    setTheme(next);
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
          className="size-11 rounded-full border-border/70 bg-card/80 shadow-sm backdrop-blur transition hover:border-lime-500/50 hover:bg-accent focus-visible:ring-2 focus-visible:ring-lime-500"
        >
          {mounted ? (
            isDark ? (
              <Moon className="size-5 text-lime-600 dark:text-lime-300" aria-hidden="true" />
            ) : (
              <Sun className="size-5 text-amber-500" aria-hidden="true" />
            )
          ) : (
            <Sun className="size-5 opacity-50" aria-hidden="true" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48 rounded-2xl border-border/70 bg-card/95 p-1.5 shadow-xl backdrop-blur">
        <DropdownMenuItem
          onClick={() => selectTheme(ThemePreference.LIGHT)}
          className="flex min-h-10 cursor-pointer items-center justify-between rounded-xl px-2.5"
        >
          <span className="flex items-center gap-2">
            <Sun className="size-4 text-amber-500" aria-hidden="true" />
            {t("theme.light")}
          </span>
          {mounted && theme === ThemePreference.LIGHT && (
            <span className="rounded-full bg-lime-400 px-2 py-0.5 text-[11px] font-bold text-emerald-950">{t("theme.active")}</span>
          )}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => selectTheme(ThemePreference.DARK)}
          className="flex min-h-10 cursor-pointer items-center justify-between rounded-xl px-2.5"
        >
          <span className="flex items-center gap-2">
            <Moon className="size-4 text-lime-600 dark:text-lime-300" aria-hidden="true" />
            {t("theme.dark")}
          </span>
          {mounted && theme === ThemePreference.DARK && (
            <span className="rounded-full bg-lime-400 px-2 py-0.5 text-[11px] font-bold text-emerald-950">{t("theme.active")}</span>
          )}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => selectTheme(ThemePreference.SYSTEM)}
          className="flex min-h-10 cursor-pointer items-center justify-between rounded-xl px-2.5"
        >
          <span className="flex items-center gap-2">
            <Monitor className="size-4 text-muted-foreground" aria-hidden="true" />
            {t("theme.system")}
          </span>
          {mounted && theme === ThemePreference.SYSTEM && (
            <span className="rounded-full bg-lime-400 px-2 py-0.5 text-[11px] font-bold text-emerald-950">{t("theme.active")}</span>
          )}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
