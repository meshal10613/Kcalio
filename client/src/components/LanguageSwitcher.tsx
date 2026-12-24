"use client";

import { Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTranslation } from "@/i18n/I18nProvider";
import { AppLanguage } from "@/types/enum";
import { useAppSelector } from "@/store";
import { useUpdateProfileMutation } from "@/store/api/authApi";

export function LanguageSwitcher() {
  const { language, setLanguage, t } = useTranslation();
  const user = useAppSelector((state) => state.user.user);
  const [updateProfile] = useUpdateProfileMutation();

  function handleSelect(next: AppLanguage) {
    setLanguage(next);
    if (user) {
      void updateProfile({
        name: user.name,
        dailyCalorieGoal: user.dailyCalorieGoal,
        preferredLanguage: next,
      }).catch(() => undefined);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={t("nav.language")}
          className="h-9 gap-1.5 rounded-lg border-border/70 bg-background/80 px-2.5 text-xs font-medium backdrop-blur-xs"
        >
          <Globe className="size-3.5 text-primary" aria-hidden="true" />
          <span>{language === AppLanguage.BN ? "বাংলা" : "EN"}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuItem
          onClick={() => handleSelect(AppLanguage.EN)}
          className="flex items-center justify-between"
        >
          <span>English</span>
          {language === AppLanguage.EN && (
            <span className="text-xs font-medium text-primary">
              {t("theme.active")}
            </span>
          )}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => handleSelect(AppLanguage.BN)}
          className="flex items-center justify-between"
        >
          <span>বাংলা (Bangla)</span>
          {language === AppLanguage.BN && (
            <span className="text-xs font-medium text-primary">
              {t("theme.active")}
            </span>
          )}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
