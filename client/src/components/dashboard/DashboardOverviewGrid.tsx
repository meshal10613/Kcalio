"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Check,
  ChevronRight,
  Droplets,
  Dumbbell,
  Flame,
  Info,
  Lock,
  Minus,
  Play,
  Plus,
  Sparkles,
  Utensils,
} from "lucide-react";
import { FoodImage } from "@/components/dashboard/FoodImage";
import type { MealModalPrefill } from "@/components/dashboard/MealEntryModal";
import { MilestoneBadgeEmblem } from "@/components/dashboard/MilestoneBadgeEmblem";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  calculateBmi,
  calculateMealCalories,
  cn,
  COOKING_STYLE_META,
  formatKcal,
  parseCalendarDate,
} from "@/lib/utils";
import {
  useGetDailyWorkoutsQuery,
  useUpdateWorkoutLogMutation,
} from "@/store/api/workoutsApi";
import { useGetBodyMetricsQuery } from "@/store/api/metricsApi";
import type { DashboardStatsResponse } from "@/types/dashboard";
import { CookingStyle, MealPeriod, MetricRange } from "@/types/enum";
import type { FoodItemDTO } from "@/types/food";
import type { MealLogDTO } from "@/types/meal";
import type { UserProfile } from "@/types/user";
import { toast } from "sonner";

interface DashboardOverviewGridProps {
  user: UserProfile | null;
  stats: DashboardStatsResponse | undefined;
  meals: MealLogDTO[];
  foods: FoodItemDTO[];
  selectedDate: string;
  onOpenAddModal: (prefill?: MealModalPrefill) => void;
  onScrollToMeals: () => void;
}

const CARD_SURFACE =
  "rounded-2xl border border-border/80 bg-card/95 shadow-xs backdrop-blur-xs dark:border-emerald-500/15 dark:bg-[#0c1412]/95";

const CHIP_SURFACE =
  "rounded-xl border border-border/70 bg-muted/40 dark:border-white/10 dark:bg-white/[0.04]";

function MiniMacroRing({
  percent,
  color,
  trackClass = "stroke-muted/50 dark:stroke-white/10",
  label,
  grams,
  goal,
  emoji,
}: {
  percent: number;
  color: string;
  trackClass?: string;
  label: string;
  grams: number;
  goal: number;
  emoji: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = 24;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="flex flex-col items-center text-center">
      <span className="mb-1.5 text-base leading-none" aria-hidden="true">
        {emoji}
      </span>
      <div className="relative flex size-16 items-center justify-center">
        <svg className="size-full -rotate-90" viewBox="0 0 60 60">
          <circle
            cx="30"
            cy="30"
            r={r}
            fill="none"
            strokeWidth="5"
            className={trackClass}
          />
          <circle
            cx="30"
            cy="30"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            className="transition-all duration-500"
          />
        </svg>
        <span className="absolute text-xs font-bold tabular-nums text-foreground">
          {Math.round(clamped)}%
        </span>
      </div>
      <p className="mt-2 text-xs font-medium text-muted-foreground">{label}</p>
      <p className="text-sm font-bold tabular-nums text-foreground">
        {Math.round(grams)}g
      </p>
      <p className="text-[11px] tabular-nums text-muted-foreground">
        / {Math.round(goal)}g
      </p>
      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-muted dark:bg-white/10">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${clamped}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

export function DashboardOverviewGrid({
  user,
  stats,
  meals,
  foods,
  selectedDate,
  onOpenAddModal,
  onScrollToMeals,
}: DashboardOverviewGridProps) {
  const { data: workoutsData } = useGetDailyWorkoutsQuery({ date: selectedDate });
  const { data: metricsData } = useGetBodyMetricsQuery({ range: MetricRange.D30 });
  const [toggleWorkout] = useUpdateWorkoutLogMutation();

  const dailyGoal = stats?.dailyCalorieGoal ?? user?.dailyCalorieGoal ?? 2100;
  const totalKcal = stats?.totalKcal ?? 0;
  const burnedToday = stats?.caloriesBurnedToday ?? 0;
  const remainingKcal = Math.max(0, dailyGoal - totalKcal);
  const overKcal = Math.max(0, totalKcal - dailyGoal);
  const pct = dailyGoal > 0 ? Math.min(100, Math.round((totalKcal / dailyGoal) * 100)) : 0;

  const proteinConsumed = stats?.macrosEstimate?.proteinGrams ?? 0;
  const carbsConsumed = stats?.macrosEstimate?.carbsGrams ?? 0;
  const fatConsumed = stats?.macrosEstimate?.fatGrams ?? 0;

  const proteinGoal = user?.recommendations?.proteinGrams ?? 120;
  const carbsGoal = user?.recommendations?.carbsGrams ?? 250;
  const fatGoal = user?.recommendations?.fatGrams ?? 70;
  const waterGoalMl = user?.recommendations?.dailyWaterGoalMl ?? 2200;

  const weeklyTrend = stats?.weeklyTrend ?? [];
  const onTrackDays = weeklyTrend.filter(
    (d) => d.totalKcal > 0 && d.totalKcal <= d.goal
  ).length;

  const formattedShortDate = parseCalendarDate(selectedDate).toLocaleDateString(
    "en-US",
    { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }
  );

  // Main calorie ring geometry
  const ringR = 78;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc - (pct / 100) * ringCirc;

  // Portion Simulator state
  const simulatorFoods = useMemo(() => foods.slice(0, 15), [foods]);
  const [simFoodId, setSimFoodId] = useState<string>("");
  const activeSimFood = useMemo(
    () =>
      simulatorFoods.find((f) => f.id === simFoodId) ??
      simulatorFoods[0] ??
      null,
    [simulatorFoods, simFoodId]
  );
  const [simGrams, setSimGrams] = useState<number>(180);
  const [simStyle, setSimStyle] = useState<CookingStyle>(CookingStyle.STANDARD);

  const simKcalPer100g = activeSimFood?.kcalPer100g ?? 140;
  const simTotalKcal = calculateMealCalories(simGrams, simKcalPer100g, simStyle);
  const simStandardKcal = calculateMealCalories(
    simGrams,
    simKcalPer100g,
    CookingStyle.STANDARD
  );
  const simDelta = simTotalKcal - simStandardKcal;

  // Meal Timeline featured slots
  const timelineSlots: Array<{ key: MealPeriod; label: string; time: string }> = [
    { key: MealPeriod.BREAKFAST, label: "Breakfast", time: "8:00 AM" },
    { key: MealPeriod.LUNCH, label: "Lunch", time: "1:00 PM" },
    { key: MealPeriod.AFTERNOON_SNACK, label: "Snack", time: "4:00 PM" },
  ];

  // Next Workout
  const dailyWorkouts = workoutsData?.logs ?? [];
  const nextWorkout =
    dailyWorkouts.find((w) => !w.completed) ?? dailyWorkouts[0] ?? null;
  const completedWorkoutCount = dailyWorkouts.filter((w) => w.completed).length;

  // Body metrics
  const latestWeight =
    metricsData?.summary?.latestWeight ?? user?.weight ?? null;
  const weightChange = metricsData?.summary?.weightChange ?? null;
  const latestBmi =
    metricsData?.summary?.latestBmi ??
    calculateBmi(latestWeight, user?.height ?? null);
  const bmiLabel =
    latestBmi === null
      ? "—"
      : latestBmi < 18.5
        ? "Low"
        : latestBmi <= 24.9
          ? "Healthy"
          : "High";

  // Sparkline points for Body Card
  const sparkPath = useMemo(() => {
    const metricEntries = metricsData?.entries ?? [];
    if (metricEntries.length < 2) {
      return "M 0 32 Q 55 24, 110 26 T 220 18";
    }
    const weights = metricEntries.map((e) => e.weight);
    const minW = Math.min(...weights);
    const maxW = Math.max(...weights);
    const span = Math.max(0.5, maxW - minW);
    return metricEntries
      .map((e, i) => {
        const x = (i / (metricEntries.length - 1)) * 220;
        const y = 38 - ((e.weight - minW) / span) * 28;
        return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(" ");
  }, [metricsData?.entries]);

  // Top 3 Badges (prioritize BMI/BMR/Streak)
  const featuredBadges = useMemo(() => {
    const all = user?.badges ?? [];
    const priorityKeys = [
      "PERFECT_BMI",
      "OPTIMAL_BMR",
      "WORKOUT_STREAK_7",
      "CALORIE_STREAK_3",
      "FIRST_WORKOUT",
      "FIRST_MEAL",
    ];
    const picked: typeof all = [];
    for (const key of priorityKeys) {
      const found = all.find((b) => b.key === key);
      if (found) picked.push(found);
      if (picked.length >= 3) break;
    }
    for (const b of all) {
      if (picked.length >= 3) break;
      if (!picked.some((p) => p.key === b.key)) picked.push(b);
    }
    return picked;
  }, [user?.badges]);

  const workoutStreak = user?.streaks?.workoutStreak ?? 0;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* LEFT 8 COLUMNS */}
      <div className="space-y-5 lg:col-span-8">
        {/* HERO CALORIE TELEMETRY CARD */}
        <section
          aria-label="Daily calorie telemetry"
          className={cn(
            CARD_SURFACE,
            "relative overflow-hidden p-5 sm:p-6"
          )}
        >
          {/* Subtle ambient radial glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/3 size-80 -translate-x-1/2 rounded-full bg-lime-400/12 blur-3xl dark:bg-lime-400/10"
          />

          <div className="relative grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-center">
            {/* Left/Center Ring + Floating Stat Chips */}
            <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12 xl:col-span-8">
              {/* Left Info + Left Chips */}
              <div className="flex flex-col justify-between gap-3 sm:col-span-4">
                <div className={cn(CHIP_SURFACE, "p-3")}>
                  <div className="flex items-center gap-2">
                    <span className="flex size-7 items-center justify-center rounded-lg bg-amber-500/15 text-amber-500">
                      <Flame className="size-4" aria-hidden="true" />
                    </span>
                    <span className="text-xs text-muted-foreground">Burned</span>
                  </div>
                  <p className="mt-1.5 text-lg font-bold tabular-nums text-foreground">
                    {formatKcal(burnedToday)}{" "}
                    <span className="text-xs font-medium text-emerald-600 dark:text-lime-400">
                      kcal ↑
                    </span>
                  </p>
                </div>

                <div className="px-1 py-1">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <Flame className="size-3.5 text-lime-500" aria-hidden="true" />
                    Calories Today
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {formattedShortDate} ·{" "}
                    {overKcal > 0
                      ? `Over by ${formatKcal(overKcal)} kcal`
                      : "On track for your goal"}
                  </p>
                </div>

                <div className={cn(CHIP_SURFACE, "p-3")}>
                  <div className="flex items-center gap-2">
                    <span className="flex size-7 items-center justify-center rounded-lg bg-sky-500/15 text-sky-500">
                      <Activity className="size-4" aria-hidden="true" />
                    </span>
                    <span className="text-xs text-muted-foreground">Net Intake</span>
                  </div>
                  <p className="mt-1.5 text-lg font-bold tabular-nums text-foreground">
                    {formatKcal(stats?.netKcal ?? totalKcal - burnedToday)}{" "}
                    <span className="text-xs font-normal text-muted-foreground">
                      kcal
                    </span>
                  </p>
                </div>
              </div>

              {/* Center Glowing Calorie Ring */}
              <div className="flex flex-col items-center justify-center sm:col-span-4">
                <div className="relative flex size-48 items-center justify-center">
                  <svg className="size-full -rotate-90" viewBox="0 0 180 180">
                    <defs>
                      <linearGradient id="kcalioHeroRing" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#a3e635" />
                        <stop offset="100%" stopColor="#10b981" />
                      </linearGradient>
                    </defs>
                    <circle
                      cx="90"
                      cy="90"
                      r={ringR}
                      fill="none"
                      strokeWidth="12"
                      className="stroke-muted/60 dark:stroke-white/10"
                    />
                    <circle
                      cx="90"
                      cy="90"
                      r={ringR}
                      fill="none"
                      stroke="url(#kcalioHeroRing)"
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeDasharray={ringCirc}
                      strokeDashoffset={ringOffset}
                      className="transition-all duration-700"
                    />
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-3xl font-extrabold tracking-tight tabular-nums text-foreground sm:text-4xl">
                      {formatKcal(totalKcal)}
                    </span>
                    <span className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                      / {formatKcal(dailyGoal)} kcal
                    </span>
                    <span
                      className={cn(
                        "mt-2 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums",
                        overKcal > 0
                          ? "bg-rose-500/15 text-rose-600 dark:text-rose-300"
                          : "bg-lime-500/20 text-lime-700 dark:bg-lime-400/20 dark:text-lime-300"
                      )}
                    >
                      {overKcal > 0
                        ? `${formatKcal(overKcal)} over`
                        : `${formatKcal(remainingKcal)} left`}
                    </span>
                    <span className="mt-1.5 text-[11px] text-muted-foreground tabular-nums">
                      {pct}% of daily goal
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Chips (Protein + Water) */}
              <div className="flex flex-col justify-between gap-3 sm:col-span-4">
                <div className={cn(CHIP_SURFACE, "p-3")}>
                  <div className="flex items-center gap-2">
                    <span className="flex size-7 items-center justify-center rounded-lg bg-lime-500/15 text-lime-600 dark:text-lime-400">
                      <Utensils className="size-4" aria-hidden="true" />
                    </span>
                    <span className="text-xs text-muted-foreground">Protein</span>
                  </div>
                  <p className="mt-1.5 text-lg font-bold tabular-nums text-foreground">
                    {Math.round(proteinConsumed)}g{" "}
                    <span className="text-xs font-normal text-muted-foreground">
                      / {Math.round(proteinGoal)}g goal
                    </span>
                  </p>
                </div>

                <div className={cn(CHIP_SURFACE, "p-3")}>
                  <div className="flex items-center gap-2">
                    <span className="flex size-7 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-500">
                      <Droplets className="size-4" aria-hidden="true" />
                    </span>
                    <span className="text-xs text-muted-foreground">Water Target</span>
                  </div>
                  <p className="mt-1.5 text-lg font-bold tabular-nums text-foreground">
                    {(waterGoalMl / 1000).toFixed(1)}L
                  </p>
                  <div className="mt-1.5 flex items-center gap-1">
                    {Array.from({ length: 6 }, (_, i) => (
                      <span
                        key={i}
                        className={cn(
                          "h-1.5 flex-1 rounded-full",
                          i < 4
                            ? "bg-cyan-500"
                            : "bg-muted-foreground/20 dark:bg-white/10"
                        )}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: This Week Mini Bar Chart */}
            <div className="space-y-3 xl:col-span-4">
              <div className={cn(CHIP_SURFACE, "p-4")}>
                <p className="text-xs font-semibold text-foreground">This Week</p>
                <div className="mt-4 flex h-28 items-end justify-between gap-2">
                  {(weeklyTrend.length > 0
                    ? weeklyTrend
                    : Array.from({ length: 7 }, (_, i) => ({
                        date: String(i),
                        label: ["S", "M", "T", "W", "T", "F", "S"][i] ?? "D",
                        totalKcal: 0,
                        burnedKcal: 0,
                        goal: dailyGoal,
                        slotTotals: {},
                      }))
                  ).map((day) => {
                    const ratio =
                      day.goal > 0
                        ? Math.min(1.15, day.totalKcal / day.goal)
                        : 0;
                    const heightPct = day.totalKcal > 0 ? Math.max(16, Math.round(ratio * 100)) : 12;
                    const isSelected = day.date === selectedDate;
                    return (
                      <div
                        key={day.date}
                        className="flex flex-1 flex-col items-center gap-1.5"
                      >
                        <div className="flex h-20 w-full items-end justify-center">
                          <div
                            title={`${day.label}: ${formatKcal(day.totalKcal)} kcal`}
                            className={cn(
                              "w-2.5 rounded-full transition-all duration-500",
                              day.totalKcal === 0
                                ? "bg-muted-foreground/20 dark:bg-white/10"
                                : isSelected
                                  ? "bg-linear-to-t from-emerald-500 to-lime-400 shadow-xs"
                                  : "bg-linear-to-t from-emerald-600/70 to-lime-400/80"
                            )}
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span
                          className={cn(
                            "text-[10px] font-medium",
                            isSelected
                              ? "font-bold text-primary"
                              : "text-muted-foreground"
                          )}
                        >
                          {day.label.slice(0, 1)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div
                className={cn(
                  CHIP_SURFACE,
                  "flex items-center gap-2 px-3 py-2.5 text-xs text-muted-foreground"
                )}
              >
                <Sparkles className="size-3.5 shrink-0 text-lime-500" aria-hidden="true" />
                <span>
                  On track{" "}
                  <strong className="text-foreground">
                    {onTrackDays}/7 days
                  </strong>{" "}
                  this week
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* BOTTOM 3-CARD ROW: MACROS | MEAL TIMELINE | PORTION SIMULATOR */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {/* Macros Card */}
          <section className={cn(CARD_SURFACE, "flex flex-col justify-between p-4 sm:p-5")}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">Macros</h2>
              <Link
                href="/dashboard/body"
                className="inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Details
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3">
              <MiniMacroRing
                emoji="🍗"
                label="Protein"
                grams={proteinConsumed}
                goal={proteinGoal}
                percent={proteinGoal > 0 ? (proteinConsumed / proteinGoal) * 100 : 0}
                color="#84cc16"
              />
              <MiniMacroRing
                emoji="🍚"
                label="Carbs"
                grams={carbsConsumed}
                goal={carbsGoal}
                percent={carbsGoal > 0 ? (carbsConsumed / carbsGoal) * 100 : 0}
                color="#06b6d4"
              />
              <MiniMacroRing
                emoji="🥑"
                label="Fat"
                grams={fatConsumed}
                goal={fatGoal}
                percent={fatGoal > 0 ? (fatConsumed / fatGoal) * 100 : 0}
                color="#8b5cf6"
              />
            </div>
          </section>

          {/* Meal Timeline Card */}
          <section className={cn(CARD_SURFACE, "flex flex-col justify-between p-4 sm:p-5")}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                Meal Timeline
              </h2>
              <button
                type="button"
                onClick={onScrollToMeals}
                className="inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                View All
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Timeline axis */}
            <div className="mt-3">
              <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                {timelineSlots.map((slot) => (
                  <span key={slot.key}>{slot.time}</span>
                ))}
              </div>
              <div className="relative mt-1.5 flex items-center justify-between px-3">
                <div className="absolute inset-x-3 top-1/2 h-0.5 -translate-y-1/2 bg-border dark:bg-white/10" />
                {timelineSlots.map((slot) => {
                  const hasMeal = meals.some(
                    (m) => (m.slot ?? m.period) === slot.key
                  );
                  return (
                    <span
                      key={slot.key}
                      className={cn(
                        "relative z-10 size-2.5 rounded-full border",
                        hasMeal
                          ? "border-lime-400 bg-lime-400 shadow-xs"
                          : "border-border bg-card dark:border-white/20"
                      )}
                    />
                  );
                })}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              {timelineSlots.map((slot) => {
                const slotMeals = meals.filter(
                  (m) => (m.slot ?? m.period) === slot.key
                );
                const firstMeal = slotMeals[0];
                const slotKcal = slotMeals.reduce((s, m) => s + m.totalKcal, 0);

                return (
                  <div
                    key={slot.key}
                    className={cn(
                      "flex flex-col justify-between rounded-xl border p-2 transition-colors",
                      firstMeal
                        ? "border-lime-500/40 bg-lime-500/5 dark:border-lime-400/35 dark:bg-lime-400/8"
                        : "border-border/70 bg-muted/30 dark:border-white/10 dark:bg-white/[0.03]"
                    )}
                  >
                    <div>
                      <FoodImage
                        src={firstMeal?.foodImageUrl}
                        alt={firstMeal?.foodName ?? slot.label}
                        className="h-12 w-full rounded-lg"
                      />
                      <p className="mt-1.5 truncate text-[11px] font-semibold text-foreground">
                        {slot.label}
                      </p>
                      <p className="truncate text-[10px] text-muted-foreground">
                        {firstMeal ? firstMeal.foodName : "Not logged"}
                      </p>
                    </div>

                    <div className="mt-2">
                      <p className="text-[11px] font-bold tabular-nums text-foreground">
                        {slotKcal > 0 ? `${slotKcal} kcal` : "0 kcal"}
                      </p>
                      {firstMeal ? (
                        <span className="mt-1 inline-flex w-full items-center justify-center gap-1 rounded-md bg-lime-500/20 py-1 text-[10px] font-semibold text-lime-700 dark:text-lime-300">
                          <Check className="size-3" aria-hidden="true" />
                          Logged
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenAddModal({ period: slot.key })}
                          className="mt-1 inline-flex w-full items-center justify-center gap-0.5 rounded-md border border-border bg-background py-1 text-[10px] font-semibold text-foreground transition-colors hover:bg-muted dark:border-white/15 dark:bg-white/5"
                        >
                          <Plus className="size-3" aria-hidden="true" />
                          Add
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Portion Simulator Card */}
          <section className={cn(CARD_SURFACE, "flex flex-col justify-between p-4 sm:p-5")}>
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                Portion Simulator
                <Info className="size-3.5 text-muted-foreground" aria-hidden="true" />
              </h2>
            </div>

            <div className="mt-3 space-y-3">
              {simulatorFoods.length > 0 ? (
                <div className={cn(CHIP_SURFACE, "flex items-center gap-2.5 p-2")}>
                  <FoodImage
                    src={activeSimFood?.thumbUrl || activeSimFood?.imageUrl}
                    alt={activeSimFood?.name ?? "Food"}
                    className="size-10 shrink-0 rounded-lg"
                  />
                  <div className="min-w-0 flex-1">
                    <Select
                      value={activeSimFood?.id ?? ""}
                      onValueChange={(v) => setSimFoodId(v)}
                    >
                      <SelectTrigger className="h-7 border-0 bg-transparent px-1 text-xs font-semibold shadow-none focus:ring-0">
                        <SelectValue placeholder="Choose food" />
                      </SelectTrigger>
                      <SelectContent>
                        {simulatorFoods.map((f) => (
                          <SelectItem key={f.id} value={f.id} className="text-xs">
                            {f.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="px-1 text-[10px] text-muted-foreground tabular-nums">
                      Per 100g • {simKcalPer100g} kcal
                    </p>
                  </div>
                </div>
              ) : (
                <div className={cn(CHIP_SURFACE, "p-3 text-xs text-muted-foreground")}>
                  Add foods to simulate portions.
                </div>
              )}

              <div className="flex items-baseline justify-between">
                <div>
                  <span className="text-2xl font-extrabold tabular-nums text-foreground">
                    {simGrams}g
                  </span>
                </div>
                <span className="text-sm font-bold tabular-nums text-lime-600 dark:text-lime-400">
                  = {simTotalKcal} kcal
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease grams"
                  onClick={() => setSimGrams((g) => Math.max(50, g - 10))}
                  className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground hover:text-foreground dark:border-white/15 dark:bg-white/5"
                >
                  <Minus className="size-3" />
                </button>
                <input
                  type="range"
                  aria-label="Portion grams"
                  min={50}
                  max={350}
                  step={5}
                  value={simGrams}
                  onChange={(e) => setSimGrams(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer accent-lime-500"
                />
                <button
                  type="button"
                  aria-label="Increase grams"
                  onClick={() => setSimGrams((g) => Math.min(350, g + 10))}
                  className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground hover:text-foreground dark:border-white/15 dark:bg-white/5"
                >
                  <Plus className="size-3" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    CookingStyle.LIGHT_JHOL,
                    CookingStyle.STANDARD,
                    CookingStyle.RICH_BHUNA,
                  ] as const
                ).map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => setSimStyle(style)}
                    className={cn(
                      "rounded-lg border px-1.5 py-1.5 text-[10px] font-semibold transition-colors",
                      simStyle === style
                        ? "border-lime-500/50 bg-lime-500/15 text-lime-700 dark:border-lime-400/50 dark:bg-lime-400/20 dark:text-lime-300"
                        : "border-border/70 bg-muted/30 text-muted-foreground hover:text-foreground dark:border-white/10 dark:bg-white/[0.03]"
                    )}
                  >
                    {COOKING_STYLE_META[style].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5 text-xs dark:border-white/10">
              <span className="font-medium text-lime-600 dark:text-lime-400 tabular-nums">
                {simDelta >= 0 ? `+${simDelta}` : simDelta} kcal vs Standard
              </span>
              <button
                type="button"
                onClick={() =>
                  onOpenAddModal({
                    foodItemId: activeSimFood?.id,
                    grams: simGrams,
                    cookingStyle: simStyle,
                  })
                }
                className="inline-flex items-center gap-0.5 font-semibold text-foreground hover:text-primary"
              >
                Adjust
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* RIGHT 4 COLUMNS */}
      <div className="space-y-5 lg:col-span-4">
        {/* 1. Streak Card */}
        <section className={cn(CARD_SURFACE, "p-4 sm:p-5")}>
          <div className="flex items-center gap-3.5">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-500 shadow-inner">
              <Flame className="size-7 fill-amber-500/80" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">
                {workoutStreak}-Day Streak
              </p>
              <p className="text-xl font-extrabold tracking-tight text-foreground">
                {workoutStreak} Day Streak
              </p>
              <p className="text-xs text-muted-foreground">
                {workoutStreak > 0
                  ? "Keep it up! You're on fire"
                  : "Complete today's workout to ignite"}
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-1.5">
            {(weeklyTrend.length > 0
              ? weeklyTrend
              : Array.from({ length: 7 }, (_, i) => ({
                  date: String(i),
                  label: ["S", "M", "T", "W", "T", "F", "S"][i] ?? "D",
                  totalKcal: 0,
                  burnedKcal: 0,
                  goal: dailyGoal,
                  slotTotals: {},
                }))
            ).map((day) => {
              const active = day.burnedKcal > 0 || day.totalKcal > 0;
              const isToday = day.date === selectedDate;
              return (
                <div
                  key={day.date}
                  className="flex flex-col items-center gap-1.5"
                >
                  <span
                    className={cn(
                      "flex size-7 items-center justify-center rounded-full border text-xs transition-colors",
                      isToday && active
                        ? "border-amber-500 bg-amber-500/20 text-amber-500"
                        : active
                          ? "border-lime-500/50 bg-lime-500/15 text-lime-600 dark:text-lime-400"
                          : "border-border bg-muted/40 text-muted-foreground dark:border-white/10"
                    )}
                  >
                    {isToday && active ? (
                      <Flame className="size-3.5" aria-hidden="true" />
                    ) : (
                      <Check className="size-3.5" aria-hidden="true" />
                    )}
                  </span>
                  <span className="text-[10px] font-medium text-muted-foreground">
                    {day.label.slice(0, 1)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* 2. Next Workout Card */}
        <section className={cn(CARD_SURFACE, "p-4 sm:p-5")}>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">
              Next Workout
            </h2>
            <Link
              href="/dashboard/workouts"
              className="inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              View All
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          {nextWorkout ? (
            <div className="mt-3 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-14 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-emerald-500/10 text-emerald-600 dark:border-white/10 dark:text-lime-400">
                    <Dumbbell className="size-6" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <Badge
                      variant="outline"
                      className="border-lime-500/40 bg-lime-500/15 px-2 py-0 text-[10px] font-semibold text-lime-700 dark:text-lime-300"
                    >
                      {nextWorkout.targetMuscle ||
                        nextWorkout.split.replace(/_/g, " ")}
                    </Badge>
                    <p className="mt-1 truncate text-sm font-bold text-foreground">
                      {nextWorkout.exerciseName}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {nextWorkout.sets} sets · {nextWorkout.reps}{" "}
                      {nextWorkout.measureType === "SECONDS" ? "sec" : "reps"} ·{" "}
                      {nextWorkout.caloriesBurned} kcal
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  aria-label={
                    nextWorkout.completed
                      ? "Mark workout incomplete"
                      : "Complete workout"
                  }
                  onClick={() => {
                    void toggleWorkout({
                      id: nextWorkout.id,
                      body: { completed: !nextWorkout.completed },
                    })
                      .unwrap()
                      .then(() =>
                        toast.success(
                          nextWorkout.completed
                            ? "Workout marked pending."
                            : "Workout completed!"
                        )
                      )
                      .catch(() => toast.error("Could not update workout."));
                  }}
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-full shadow-xs transition-transform active:scale-95",
                    nextWorkout.completed
                      ? "bg-emerald-500 text-white"
                      : "bg-lime-400 text-slate-950 hover:bg-lime-300"
                  )}
                >
                  {nextWorkout.completed ? (
                    <Check className="size-4 stroke-[2.5]" />
                  ) : (
                    <Play className="size-4 fill-current" />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted dark:bg-white/10">
                  <div
                    className="h-full rounded-full bg-linear-to-r from-emerald-500 to-lime-400 transition-all duration-500"
                    style={{
                      width: `${
                        dailyWorkouts.length > 0
                          ? Math.round(
                              (completedWorkoutCount / dailyWorkouts.length) *
                                100
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
                <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
                  {completedWorkoutCount} of {dailyWorkouts.length} done
                </span>
              </div>
            </div>
          ) : (
            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-dashed border-border p-3">
              <div>
                <p className="text-xs font-semibold text-foreground">
                  No workouts planned today
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Add a split routine in Workouts Studio
                </p>
              </div>
              <Button asChild size="sm" variant="outline" className="h-8 gap-1">
                <Link href="/dashboard/workouts">
                  Open
                  <ArrowRight className="size-3" />
                </Link>
              </Button>
            </div>
          )}
        </section>

        {/* 3. Body Card */}
        <section className={cn(CARD_SURFACE, "p-4 sm:p-5")}>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Body</h2>
            <Link
              href="/dashboard/body"
              className="inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              View Details
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-2.5 flex items-start justify-between gap-3">
            <div>
              <p className="text-2xl font-extrabold tracking-tight tabular-nums text-foreground">
                {latestWeight !== null ? `${latestWeight} kg` : "— kg"}
              </p>
              <p className="mt-0.5 text-xs font-medium text-lime-600 dark:text-lime-400 tabular-nums">
                {weightChange !== null
                  ? `${weightChange <= 0 ? "↓" : "↑"} ${weightChange > 0 ? `+${weightChange}` : weightChange} kg (30d)`
                  : "Log weigh-ins to track"}
              </p>
            </div>

            <div className="text-right">
              <p className="text-[11px] text-muted-foreground">BMI</p>
              <p className="text-base font-bold tabular-nums text-foreground">
                {latestBmi ?? "—"}
              </p>
              <span
                className={cn(
                  "text-[11px] font-semibold",
                  bmiLabel === "Healthy"
                    ? "text-emerald-600 dark:text-lime-400"
                    : "text-amber-600 dark:text-amber-400"
                )}
              >
                {bmiLabel}
              </span>
            </div>
          </div>

          <div className="mt-3 h-12 w-full overflow-hidden">
            <svg
              viewBox="0 0 220 44"
              className="size-full overflow-visible"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="bodySparkGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#84cc16" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#84cc16" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d={`${sparkPath} L 220 44 L 0 44 Z`}
                fill="url(#bodySparkGrad)"
              />
              <path
                d={sparkPath}
                fill="none"
                stroke="#84cc16"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </section>

        {/* 4. Badges Card */}
        <section className={cn(CARD_SURFACE, "p-4 sm:p-5")}>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Badges</h2>
            <Link
              href="/profile"
              className="inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              All
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            {featuredBadges.map((badge) => (
              <Link
                key={badge.key}
                href="/profile"
                className={cn(
                  CHIP_SURFACE,
                  "flex flex-col items-center p-2.5 text-center transition-colors hover:border-lime-500/40"
                )}
              >
                <div className="relative">
                  <MilestoneBadgeEmblem
                    badgeKey={badge.key}
                    tier={badge.tier}
                    earned={badge.earned}
                    size="xs"
                  />
                  {!badge.earned && (
                    <Lock
                      className="absolute -right-1 -bottom-1 size-3 text-muted-foreground"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <p className="mt-1.5 line-clamp-1 text-[11px] font-semibold text-foreground">
                  {badge.title}
                </p>
                <p
                  className={cn(
                    "text-[10px]",
                    badge.earned
                      ? "text-emerald-600 dark:text-lime-400"
                      : "text-muted-foreground"
                  )}
                >
                  {badge.earned ? "Unlocked" : "Locked"}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
