"use client";

import { Droplets, Flame, Sparkles, Utensils } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { useTranslation } from "@/i18n/I18nProvider";
import type { FitnessGoal } from "@/types/enum";
import type { PersonalizedRecommendations } from "@/types/user";

export function PersonalizedPlanCard({
  fitnessGoal,
  recommendations,
}: {
  fitnessGoal?: FitnessGoal;
  recommendations?: PersonalizedRecommendations;
}) {
  const { t } = useTranslation();
  if (!recommendations) return null;

  const goalLabel = fitnessGoal ? t(`goal.${fitnessGoal}`) : t("goal.MAINTAIN_WEIGHT");

  return (
    <Card className="border-border/60 bg-card kcalio-hover-lift">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Sparkles className="size-4 text-primary" aria-hidden="true" />
              {t("rec.title")}
            </CardTitle>
            <CardDescription>{t("rec.subtitle")}</CardDescription>
          </div>
          <StatusBadge tone="special" label={goalLabel} />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Targets Grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
            <p className="text-[11px] font-medium text-muted-foreground">
              {t("rec.calories")}
            </p>
            <p className="mt-1 flex items-center gap-1 font-mono text-base font-bold text-foreground">
              <Flame className="size-3.5 text-amber-500" aria-hidden="true" />
              {recommendations.recommendedCalories.toLocaleString()} kcal
            </p>
          </div>
          <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
            <p className="text-[11px] font-medium text-muted-foreground">
              {t("rec.protein")}
            </p>
            <p className="mt-1 font-mono text-base font-bold text-emerald-600 dark:text-emerald-400">
              {recommendations.proteinGrams} g
            </p>
          </div>
          <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
            <p className="text-[11px] font-medium text-muted-foreground">
              {t("rec.carbs")}
            </p>
            <p className="mt-1 font-mono text-base font-bold text-sky-600 dark:text-sky-400">
              {recommendations.carbsGrams} g
            </p>
          </div>
          <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
            <p className="text-[11px] font-medium text-muted-foreground">
              {t("rec.fat")}
            </p>
            <p className="mt-1 font-mono text-base font-bold text-amber-600 dark:text-amber-400">
              {recommendations.fatGrams} g
            </p>
          </div>
          <div className="col-span-2 rounded-xl border border-border/70 bg-muted/25 p-3 sm:col-span-1">
            <p className="text-[11px] font-medium text-muted-foreground">
              {t("rec.water")}
            </p>
            <p className="mt-1 flex items-center gap-1 font-mono text-base font-bold text-sky-600 dark:text-sky-400">
              <Droplets className="size-3.5" aria-hidden="true" />
              {(recommendations.dailyWaterGoalMl / 1000).toFixed(1)} L
            </p>
          </div>
        </div>

        {/* Meal Portions & Alternatives */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-border/70 bg-muted/15 p-3.5 space-y-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Utensils className="size-3.5 text-primary" aria-hidden="true" />
              {t("rec.mealPlan")}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {recommendations.suggestedMealPlan.map((slot) => (
                <div
                  key={slot.slot}
                  className="rounded-lg border border-border/60 bg-card px-2.5 py-2"
                >
                  <p className="text-xs font-medium text-foreground">
                    {slot.label}
                  </p>
                  <p className="font-mono text-[11px] text-muted-foreground">
                    {slot.targetKcal} kcal · ~{slot.portionGrams}g
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-border/70 bg-muted/15 p-3.5 space-y-2">
            <p className="text-xs font-semibold text-foreground">
              {t("rec.alternatives")}
            </p>
            <div className="space-y-1.5">
              {recommendations.foodAlternatives.map((alt) => (
                <div
                  key={alt.category}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-card px-2.5 py-1.5 text-xs"
                >
                  <span className="font-medium text-muted-foreground">
                    {alt.category}
                  </span>
                  <span className="text-foreground">
                    {alt.primary} →{" "}
                    <strong className="text-primary">{alt.alternative}</strong>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Personalized Guidance */}
        <div className="rounded-xl border border-primary/25 bg-primary/5 p-3.5 space-y-1">
          <p className="text-xs font-semibold text-foreground">
            {t("rec.guidance")}
          </p>
          <ul className="space-y-1 text-xs text-muted-foreground">
            {recommendations.guidanceKeys.map((gKey) => (
              <li key={gKey}>• {t(gKey)}</li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
