import { CACHE_TTL, cacheKeys, type CacheService } from "../../lib/cache";
import {
  CHART_PALETTE,
  MEAL_PERIOD_LABELS,
  MEAL_PERIOD_ORDER,
  getTodayDateKey,
  inferFoodCategory,
  parseCalendarDate,
  toDateKey,
  type MealPeriod,
} from "../../lib/nutrition";
import type { PrismaClient } from "../../generated/prisma/client";
import {
  DASHBOARD_TREND_LOOKBACK_DAYS,
  DEFAULT_DAILY_CALORIE_GOAL,
  MACRO_FALLBACK_RATIOS,
  MS_PER_DAY,
} from "./dashboard.constant";
import type {
  DailyTrendPoint,
  DashboardStatsResponse,
  StackedMealPeriodRow,
} from "./dashboard.interface";

function shiftCalendarDate(baseDateKey: string, deltaDays: number): Date {
  const base = parseCalendarDate(baseDateKey);
  return new Date(base.getTime() + deltaDays * MS_PER_DAY);
}

function buildUtcBounds(startDate: Date, endDate: Date) {
  const start = new Date(
    Date.UTC(
      startDate.getUTCFullYear(),
      startDate.getUTCMonth(),
      startDate.getUTCDate(),
      0,
      0,
      0,
      0
    )
  );
  const end = new Date(
    Date.UTC(
      endDate.getUTCFullYear(),
      endDate.getUTCMonth(),
      endDate.getUTCDate(),
      23,
      59,
      59,
      999
    )
  );
  return { start, end };
}

export class DashboardService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly cache: CacheService
  ) {}

  async getStats(userId: string, requestedDate?: string): Promise<DashboardStatsResponse> {
    const targetDateKey = toDateKey(parseCalendarDate(requestedDate || getTodayDateKey()));
    const cacheKey = cacheKeys.dashboardStats(userId, targetDateKey);

    const cached = await this.cache.get<DashboardStatsResponse>(cacheKey);
    if (cached) {
      return cached;
    }

    const windowStart = shiftCalendarDate(targetDateKey, DASHBOARD_TREND_LOOKBACK_DAYS);
    const windowEnd = parseCalendarDate(targetDateKey);
    const { start, end } = buildUtcBounds(windowStart, windowEnd);

    const [user, windowMeals, foodPresets, windowWorkouts] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { dailyCalorieGoal: true },
      }),
      this.prisma.mealLog.findMany({
        where: {
          userId,
          date: { gte: start, lte: end },
        },
        orderBy: [{ date: "asc" }, { createdAt: "asc" }],
      }),
      this.prisma.foodItem.findMany({
        where: { userId },
        select: {
          name: true,
          kcalPer100g: true,
          proteinPer100g: true,
          carbsPer100g: true,
          fatPer100g: true,
        },
      }),
      this.prisma.dailyWorkoutLog.findMany({
        where: {
          userId,
          date: { gte: start, lte: end },
        },
        orderBy: [{ date: "asc" }, { createdAt: "asc" }],
      }),
    ]);

    const dailyCalorieGoal = user?.dailyCalorieGoal ?? DEFAULT_DAILY_CALORIE_GOAL;
    const foodMap = new Map(foodPresets.map((f) => [f.name.toLowerCase(), f]));

    const dayTotalsMap = new Map<string, DailyTrendPoint>();
    for (let offset = DASHBOARD_TREND_LOOKBACK_DAYS; offset <= 0; offset += 1) {
      const d = shiftCalendarDate(targetDateKey, offset);
      const key = toDateKey(d);
      const label = d.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      });
      dayTotalsMap.set(key, {
        date: key,
        label,
        totalKcal: 0,
        burnedKcal: 0,
        goal: dailyCalorieGoal,
        morning: 0,
        midday: 0,
        afternoon: 0,
        evening: 0,
        snack: 0,
      });
    }

    const selectedDayMeals = windowMeals.filter(
      (meal) => toDateKey(meal.date) === targetDateKey
    );

    for (const meal of windowMeals) {
      const key = toDateKey(meal.date);
      const point = dayTotalsMap.get(key);
      if (!point) continue;

      const kcal = Math.round(meal.totalKcal);
      point.totalKcal += kcal;
      switch (meal.period as MealPeriod) {
        case "MORNING":
          point.morning += kcal;
          break;
        case "MIDDAY":
          point.midday += kcal;
          break;
        case "AFTERNOON":
          point.afternoon += kcal;
          break;
        case "EVENING":
          point.evening += kcal;
          break;
        case "SNACK":
          point.snack += kcal;
          break;
      }
    }

    const previousDateKey = toDateKey(shiftCalendarDate(targetDateKey, -1));
    const previousDayTotalKcal = dayTotalsMap.get(previousDateKey)?.totalKcal ?? 0;

    const subtotals = {
      MORNING: 0,
      MIDDAY: 0,
      AFTERNOON: 0,
      EVENING: 0,
      SNACK: 0,
      afternoonAndSnacks: 0,
    };

    let proteinGrams = 0;
    let carbsGrams = 0;
    let fatGrams = 0;

    const categoryAgg = new Map<string, { kcal: number; count: number }>();
    const uniqueFoods = new Map<string, { key: string; label: string; color: string }>();

    for (const meal of selectedDayMeals) {
      const kcal = Math.round(meal.totalKcal);
      const period = meal.period as MealPeriod;
      subtotals[period] += kcal;

      const category = meal.category || inferFoodCategory(meal.foodName);
      const existingCat = categoryAgg.get(category) ?? { kcal: 0, count: 0 };
      existingCat.kcal += kcal;
      existingCat.count += 1;
      categoryAgg.set(category, existingCat);

      const matchedFood = foodMap.get(meal.foodName.toLowerCase());
      if (matchedFood) {
        const factor = meal.grams / 100;
        proteinGrams += matchedFood.proteinPer100g * factor;
        carbsGrams += matchedFood.carbsPer100g * factor;
        fatGrams += matchedFood.fatPer100g * factor;
      } else {
        proteinGrams +=
          (kcal * MACRO_FALLBACK_RATIOS.PROTEIN_KCAL_SHARE) /
          MACRO_FALLBACK_RATIOS.KCAL_PER_GRAM_PROTEIN_CARBS;
        carbsGrams +=
          (kcal * MACRO_FALLBACK_RATIOS.CARBS_KCAL_SHARE) /
          MACRO_FALLBACK_RATIOS.KCAL_PER_GRAM_PROTEIN_CARBS;
        fatGrams +=
          (kcal * MACRO_FALLBACK_RATIOS.FAT_KCAL_SHARE) /
          MACRO_FALLBACK_RATIOS.KCAL_PER_GRAM_FAT;
      }

      if (!uniqueFoods.has(meal.foodName)) {
        const index = uniqueFoods.size;
        uniqueFoods.set(meal.foodName, {
          key: `food_${index}`,
          label: meal.foodName,
          color: CHART_PALETTE[index % CHART_PALETTE.length] ?? "#10b981",
        });
      }
    }

    subtotals.afternoonAndSnacks = subtotals.AFTERNOON + subtotals.SNACK;

    const totalKcal =
      subtotals.MORNING +
      subtotals.MIDDAY +
      subtotals.AFTERNOON +
      subtotals.EVENING +
      subtotals.SNACK;
    const remainingKcal = dailyCalorieGoal - totalKcal;
    const percentOfGoal =
      dailyCalorieGoal > 0 ? Math.round((totalKcal / dailyCalorieGoal) * 100) : 0;

    const foodKeys = Array.from(uniqueFoods.values());

    const stackedRows = MEAL_PERIOD_ORDER.map((period) => {
      const periodMeals = selectedDayMeals.filter((m) => m.period === period);
      const byFood = new Map<string, number>();
      for (const meal of periodMeals) {
        byFood.set(
          meal.foodName,
          (byFood.get(meal.foodName) ?? 0) + Math.round(meal.totalKcal)
        );
      }

      const segments: StackedMealPeriodRow["segments"] = [];

      const row: StackedMealPeriodRow = {
        period,
        label: MEAL_PERIOD_LABELS[period],
        totalKcal: subtotals[period],
        segments,
      };

      for (const fk of foodKeys) {
        const val = byFood.get(fk.label) ?? 0;
        row[fk.key] = val;
        if (val > 0) {
          segments.push({
            key: fk.key,
            foodName: fk.label,
            kcal: val,
            color: fk.color,
          });
        }
      }

      return row;
    });

    const categoryBreakdown = Array.from(categoryAgg.entries())
      .sort((a, b) => b[1].kcal - a[1].kcal)
      .map(([category, info], idx) => ({
        category,
        kcal: info.kcal,
        percentage: totalKcal > 0 ? Math.round((info.kcal / totalKcal) * 100) : 0,
        count: info.count,
        color: CHART_PALETTE[idx % CHART_PALETTE.length] ?? "#10b981",
      }));

    for (const workout of windowWorkouts) {
      const key = toDateKey(workout.date);
      const point = dayTotalsMap.get(key);
      if (point && workout.completed) {
        point.burnedKcal += Math.round(workout.caloriesBurned);
      }
    }

    const selectedDayWorkouts = windowWorkouts.filter(
      (workout) => toDateKey(workout.date) === targetDateKey
    );
    const caloriesBurnedToday = selectedDayWorkouts.reduce(
      (acc, w) => (w.completed ? acc + Math.round(w.caloriesBurned) : acc),
      0
    );
    const plannedBurnKcalToday = selectedDayWorkouts.reduce(
      (acc, w) => acc + Math.round(w.caloriesBurned),
      0
    );
    const completedWorkoutsCount = selectedDayWorkouts.filter((w) => w.completed).length;
    const plannedWorkoutsCount = selectedDayWorkouts.length;
    const netKcal = totalKcal - caloriesBurnedToday;
    const remainingAfterWorkouts = dailyCalorieGoal - totalKcal + caloriesBurnedToday;

    const stats: DashboardStatsResponse = {
      date: targetDateKey,
      dailyCalorieGoal,
      totalKcal,
      caloriesBurnedToday,
      plannedBurnKcalToday,
      completedWorkoutsCount,
      plannedWorkoutsCount,
      netKcal,
      remainingAfterWorkouts,
      previousDayTotalKcal,
      remainingKcal,
      percentOfGoal,
      subtotals,
      macrosEstimate: {
        proteinGrams: Math.round(proteinGrams),
        carbsGrams: Math.round(carbsGrams),
        fatGrams: Math.round(fatGrams),
      },
      stackedPeriods: {
        rows: stackedRows,
        foodKeys,
      },
      categoryBreakdown,
      weeklyTrend: Array.from(dayTotalsMap.values()),
      mealCount: selectedDayMeals.length,
    };

    await this.cache.set(cacheKey, stats, CACHE_TTL.DASHBOARD_STATS_SECONDS);

    return stats;
  }
}
