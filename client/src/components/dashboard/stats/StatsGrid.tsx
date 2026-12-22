"use client";

import { Apple, Flame, Sun, Sunrise } from "lucide-react";
import { StatsCard } from "@/components/dashboard/stats/StatsCard";
import { formatKcal } from "@/lib/utils";
import type { DashboardStatsResponse } from "@/types/dashboard";

interface StatsGridProps {
  stats?: DashboardStatsResponse;
  isLoading: boolean;
}

export function StatsGrid({ stats, isLoading }: StatsGridProps) {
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

  const morning = stats?.subtotals.MORNING ?? 0;
  const midday = stats?.subtotals.MIDDAY ?? 0;
  const afternoonAndSnacks = stats?.subtotals.afternoonAndSnacks ?? 0;

  return (
    <section
      aria-label="Daily calorie summary metrics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <StatsCard
        title="Total Calories"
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
        title="Morning Subtotal"
        value={morning}
        subtitle="Ruti, egg, cha & breakfast"
        icon={Sunrise}
        tone="amber"
        badge={{
          label:
            totalKcal > 0
              ? `${Math.round((morning / totalKcal) * 100)}% of day`
              : "0% of day",
          direction: "neutral",
          tone: "neutral",
        }}
        isLoading={isLoading}
      />

      <StatsCard
        title="Midday Subtotal"
        value={midday}
        subtitle="Rice, fish/meat curry & torkari"
        icon={Sun}
        tone="sky"
        badge={{
          label:
            totalKcal > 0
              ? `${Math.round((midday / totalKcal) * 100)}% of day`
              : "0% of day",
          direction: "neutral",
          tone: "neutral",
        }}
        isLoading={isLoading}
      />

      <StatsCard
        title="Afternoon / Snacks"
        value={afternoonAndSnacks}
        subtitle="Guava, muri, tea & light bites"
        icon={Apple}
        tone="violet"
        badge={{
          label:
            stats?.subtotals.EVENING
              ? `Evening: ${formatKcal(stats.subtotals.EVENING)} kcal`
              : totalKcal > 0
              ? `${Math.round((afternoonAndSnacks / totalKcal) * 100)}% of day`
              : "0% of day",
          direction: "neutral",
          tone: "neutral",
        }}
        isLoading={isLoading}
      />
    </section>
  );
}
