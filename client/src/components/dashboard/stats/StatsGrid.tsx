"use client";

import { Apple, Flame, Sun, Sunrise } from "lucide-react";
import { StatsCard } from "@/components/dashboard/stats/StatsCard";
import { formatKcal } from "@/lib/utils";
import { useTranslation } from "@/i18n/I18nProvider";
import { MealPeriod } from "@/types/enum";
import type { DashboardStatsResponse } from "@/types/dashboard";

interface StatsGridProps {
  stats?: DashboardStatsResponse;
  isLoading: boolean;
}

export function StatsGrid({ stats, isLoading }: StatsGridProps) {
  const { t } = useTranslation();
  const totalKcal = stats?.totalKcal ?? 0;
  const burnedToday = stats?.caloriesBurnedToday ?? 0;
  const netKcal = stats?.netKcal ?? totalKcal;
  const dailyGoal = stats?.dailyCalorieGoal ?? 2000;
  const percent = stats?.percentOfGoal ?? 0;
  const remaining = stats?.remainingAfterWorkouts ?? stats?.remainingKcal ?? dailyGoal;
  const prevTotal = stats?.previousDayTotalKcal ?? 0;

  const deltaFromPrev = totalKcal - prevTotal;
  const netPercent = dailyGoal > 0 ? Math.round((netKcal / dailyGoal) * 100) : percent;
  const totalTone =
    netPercent > 100 ? "rose" : netPercent >= 85 ? "amber" : "emerald";

  const totalBadgeTone =
    netPercent > 100 ? "danger" : netPercent >= 85 ? "warning" : "positive";

  const slotSubtotals = stats?.slotSubtotals ?? [];
  const findSlot = (key: string) =>
    slotSubtotals.find((s) => s.key === key)?.totalKcal ?? 0;
  const breakfast = findSlot(MealPeriod.BREAKFAST);
  const lunch = findSlot(MealPeriod.LUNCH);
  const dinner = findSlot(MealPeriod.DINNER);
  const snacksAndOther = slotSubtotals
    .filter((s) => s.key !== MealPeriod.BREAKFAST && s.key !== MealPeriod.LUNCH)
    .reduce((sum, s) => sum + s.totalKcal, 0);

  return (
    <section
      aria-label="Daily calorie summary metrics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <StatsCard
        title={t("stats.totalCalories")}
        value={totalKcal}
        subtitle={
          burnedToday > 0
            ? `${formatKcal(remaining)} kcal net left (-${formatKcal(burnedToday)} burned)`
            : remaining >= 0
              ? `${formatKcal(remaining)} kcal left of ${formatKcal(dailyGoal)}`
              : `${formatKcal(Math.abs(remaining))} kcal over ${formatKcal(dailyGoal)} goal`
        }
        icon={Flame}
        tone={totalTone}
        badge={{
          label:
            burnedToday > 0
              ? `Net: ${formatKcal(netKcal)} kcal`
              : prevTotal > 0
                ? `${deltaFromPrev >= 0 ? "+" : ""}${formatKcal(deltaFromPrev)} vs yesterday`
                : `${percent}% of daily goal`,
          direction:
            prevTotal > 0 && burnedToday === 0
              ? deltaFromPrev > 0
                ? "up"
                : deltaFromPrev < 0
                ? "down"
                : "neutral"
              : "neutral",
          tone: totalBadgeTone,
        }}
        isLoading={isLoading}
      />

      <StatsCard
        title={t("stats.breakfast")}
        value={breakfast}
        subtitle={t("stats.breakfastSub")}
        icon={Sunrise}
        tone="amber"
        badge={{
          label:
            totalKcal > 0
              ? `${Math.round((breakfast / totalKcal) * 100)}% of day`
              : "0% of day",
          direction: "neutral",
          tone: "neutral",
        }}
        isLoading={isLoading}
      />

      <StatsCard
        title={t("stats.lunch")}
        value={lunch}
        subtitle={t("stats.lunchSub")}
        icon={Sun}
        tone="sky"
        badge={{
          label:
            totalKcal > 0
              ? `${Math.round((lunch / totalKcal) * 100)}% of day`
              : "0% of day",
          direction: "neutral",
          tone: "neutral",
        }}
        isLoading={isLoading}
      />

      <StatsCard
        title={t("stats.dinnerSnacks")}
        value={snacksAndOther}
        subtitle={t("stats.dinnerSnacksSub")}
        icon={Apple}
        tone="violet"
        badge={{
          label:
            dinner > 0
              ? `Dinner: ${formatKcal(dinner)} kcal`
              : totalKcal > 0
              ? `${Math.round((snacksAndOther / totalKcal) * 100)}% of day`
              : "0% of day",
          direction: "neutral",
          tone: "neutral",
        }}
        isLoading={isLoading}
      />
    </section>
  );
}
