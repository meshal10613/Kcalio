import {
  CACHE_TTL,
  cacheKeys,
  getCacheVersion,
  type CacheService,
} from "../../lib/cache";
import {
  CHART_PALETTE,
  DEFAULT_TIMEZONE,
  MEAL_SLOTS,
  getTodayDateKey,
  inferFoodCategory,
  parseCalendarDate,
  toDateKey,
  type MealSlotKey,
} from "../../lib/nutrition";
import type { PrismaClient } from "../../../generated/prisma/client";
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
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { dailyCalorieGoal: true, timezone: true },
    });
    const targetDateKey = toDateKey(
      parseCalendarDate(
        requestedDate || getTodayDateKey(user?.timezone ?? DEFAULT_TIMEZONE)
      )
    );
    const version = await getCacheVersion(
      this.cache,
      cacheKeys.dashboardStatsVersion(userId)
    );
    const cacheKey = cacheKeys.dashboardStats(userId, targetDateKey, version);

    const cached = await this.cache.get<DashboardStatsResponse>(cacheKey);
    if (cached) {
      return cached;
    }

    const windowStart = shiftCalendarDate(targetDateKey, DASHBOARD_TREND_LOOKBACK_DAYS);
    const windowEnd = parseCalendarDate(targetDateKey);
    const { start, end } = buildUtcBounds(windowStart, windowEnd);

    const [windowMeals, windowWorkouts] = await Promise.all([
      this.prisma.mealLog.findMany({
        where: {
          userId,
          date: { gte: start, lte: end },
        },
        select: {
          date: true,
          period: true,
          foodName: true,
          category: true,
          totalKcal: true,
          proteinGrams: true,
          carbsGrams: true,
          fatGrams: true,
          macrosEstimated: true,
        },
        orderBy: [{ date: "asc" }, { createdAt: "asc" }],
      }),
      this.prisma.dailyWorkoutLog.findMany({
        where: {
          userId,
          date: { gte: start, lte: end },
        },
        select: {
          date: true,
          sets: true,
          caloriesBurned: true,
          completed: true,
          completedSetIndices: true,
        },
        orderBy: [{ date: "asc" }, { createdAt: "asc" }],
      }),
    ]);

    const dailyCalorieGoal = user?.dailyCalorieGoal ?? DEFAULT_DAILY_CALORIE_GOAL;

    const createEmptySlotTotals = (): Record<MealSlotKey, number> =>
      Object.fromEntries(MEAL_SLOTS.map((s) => [s.key, 0])) as Record<
        MealSlotKey,
        number
      >;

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
        slotTotals: createEmptySlotTotals(),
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
      const slotKey = meal.period as MealSlotKey;
      point.slotTotals[slotKey] = (point.slotTotals[slotKey] ?? 0) + kcal;
    }

    const previousDateKey = toDateKey(shiftCalendarDate(targetDateKey, -1));
    const previousDayTotalKcal = dayTotalsMap.get(previousDateKey)?.totalKcal ?? 0;

    const slotSubtotalMap = new Map<
      MealSlotKey,
      { totalKcal: number; mealCount: number }
    >(MEAL_SLOTS.map((s) => [s.key, { totalKcal: 0, mealCount: 0 }]));

    let proteinGrams = 0;
    let carbsGrams = 0;
    let fatGrams = 0;
    let hasEstimatedMacros = false;

    const categoryAgg = new Map<string, { kcal: number; count: number }>();
    const uniqueFoods = new Map<string, { key: string; label: string; color: string }>();

    for (const meal of selectedDayMeals) {
      const kcal = Math.round(meal.totalKcal);
      const slotKey = meal.period as MealSlotKey;
      const slotEntry = slotSubtotalMap.get(slotKey);
      if (slotEntry) {
        slotEntry.totalKcal += kcal;
        slotEntry.mealCount += 1;
      }

      const category = meal.category || inferFoodCategory(meal.foodName);
      const existingCat = categoryAgg.get(category) ?? { kcal: 0, count: 0 };
      existingCat.kcal += kcal;
      existingCat.count += 1;
      categoryAgg.set(category, existingCat);

      if (
        meal.proteinGrams != null &&
        meal.carbsGrams != null &&
        meal.fatGrams != null
      ) {
        proteinGrams += meal.proteinGrams;
        carbsGrams += meal.carbsGrams;
        fatGrams += meal.fatGrams;
        if (meal.macrosEstimated) {
          hasEstimatedMacros = true;
        }
      } else {
        hasEstimatedMacros = true;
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

    const slotSubtotals = MEAL_SLOTS.map((slot) => {
      const agg = slotSubtotalMap.get(slot.key) ?? {
        totalKcal: 0,
        mealCount: 0,
      };
      return {
        key: slot.key,
        label: slot.label,
        timeRange: slot.timeRange,
        color: slot.color,
        totalKcal: agg.totalKcal,
        mealCount: agg.mealCount,
      };
    });

    const totalKcal = slotSubtotals.reduce((sum, s) => sum + s.totalKcal, 0);
    const remainingKcal = dailyCalorieGoal - totalKcal;
    const percentOfGoal =
      dailyCalorieGoal > 0 ? Math.round((totalKcal / dailyCalorieGoal) * 100) : 0;

    const foodKeys = Array.from(uniqueFoods.values());

    const stackedRows = MEAL_SLOTS.map((slot) => {
      const periodMeals = selectedDayMeals.filter((m) => m.period === slot.key);
      const byFood = new Map<string, number>();
      for (const meal of periodMeals) {
        byFood.set(
          meal.foodName,
          (byFood.get(meal.foodName) ?? 0) + Math.round(meal.totalKcal)
        );
      }

      const segments: StackedMealPeriodRow["segments"] = [];

      const row: StackedMealPeriodRow = {
        slot: slot.key,
        label: slot.label,
        timeRange: slot.timeRange,
        color: slot.color,
        totalKcal: slotSubtotalMap.get(slot.key)?.totalKcal ?? 0,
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

    const earnedBurn = (w: {
      sets?: number;
      caloriesBurned: number;
      completed: boolean;
      completedSetIndices?: number[] | null;
    }) => {
      const idxCount = w.completedSetIndices?.length ?? 0;
      if (idxCount > 0 && w.sets && w.sets > 0) {
        return Math.round(
          w.caloriesBurned * (Math.min(idxCount, w.sets) / w.sets)
        );
      }
      return w.completed ? Math.round(w.caloriesBurned) : 0;
    };

    for (const workout of windowWorkouts) {
      const key = toDateKey(workout.date);
      const point = dayTotalsMap.get(key);
      if (point) {
        point.burnedKcal += earnedBurn(workout);
      }
    }

    const selectedDayWorkouts = windowWorkouts.filter(
      (workout) => toDateKey(workout.date) === targetDateKey
    );
    const caloriesBurnedToday = selectedDayWorkouts.reduce(
      (acc, w) => acc + earnedBurn(w),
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
      slots: [...MEAL_SLOTS],
      slotSubtotals,
      macrosEstimate: {
        proteinGrams: Math.round(proteinGrams),
        carbsGrams: Math.round(carbsGrams),
        fatGrams: Math.round(fatGrams),
        estimated: hasEstimatedMacros,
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
