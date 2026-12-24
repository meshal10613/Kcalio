import {
  bumpCacheVersion,
  cacheKeys,
  type CacheService,
} from "../../lib/cache";
import { BadRequestError, NotFoundError } from "../../lib/errors";
import {
  COOKING_STYLE_MULTIPLIER,
  CookingStyle,
  DEFAULT_TIMEZONE,
  calculateMealCalories,
  dayRangeFromKey,
  getTodayDateKey,
  inferFoodCategory,
  parseCalendarDate,
  resolveMealSlot,
  toDateKey,
  type MealPeriod,
} from "../../lib/nutrition";
import { MACRO_FALLBACK_RATIOS } from "../dashboard/dashboard.constant";
import { awardEligibleBadges } from "../streaks/streaks.service";
import type { PrismaClient } from "../../../generated/prisma/client";
import { MEAL_MESSAGES } from "./meals.constant";
import type {
  CreateMealBody,
  DeleteMealResult,
  MealLogDTO,
  MealsQuery,
  UpdateMealBody,
} from "./meals.interface";

function toMealLogDTO(meal: {
  id: string;
  userId: string;
  foodItemId?: string | null;
  date: Date;
  eatenAt?: Date | null;
  period: string;
  foodName: string;
  foodImageUrl?: string | null;
  category: string;
  grams: number;
  kcalPer100g: number;
  totalKcal: number;
  proteinGrams?: number | null;
  carbsGrams?: number | null;
  fatGrams?: number | null;
  macrosEstimated?: boolean;
  cookingStyle: string;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}): MealLogDTO {
  return {
    id: meal.id,
    userId: meal.userId,
    foodItemId: meal.foodItemId ?? null,
    date: toDateKey(meal.date),
    eatenAt: meal.eatenAt ? meal.eatenAt.toISOString() : null,
    slot: meal.period as MealPeriod,
    period: meal.period as MealPeriod,
    foodName: meal.foodName,
    foodImageUrl: meal.foodImageUrl ?? null,
    category: meal.category,
    grams: meal.grams,
    kcalPer100g: meal.kcalPer100g,
    totalKcal: meal.totalKcal,
    proteinGrams: meal.proteinGrams ?? null,
    carbsGrams: meal.carbsGrams ?? null,
    fatGrams: meal.fatGrams ?? null,
    macrosEstimated: Boolean(meal.macrosEstimated),
    cookingStyle: meal.cookingStyle as CookingStyle,
    notes: meal.notes,
    createdAt: meal.createdAt.toISOString(),
    updatedAt: meal.updatedAt.toISOString(),
  };
}

function computeMacroSnapshot(
  grams: number,
  totalKcal: number,
  matchedPreset?: {
    proteinPer100g: number;
    carbsPer100g: number;
    fatPer100g: number;
  } | null,
  cookingStyle: CookingStyle = CookingStyle.STANDARD
): {
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  macrosEstimated: boolean;
} {
  if (matchedPreset) {
    const multiplier = COOKING_STYLE_MULTIPLIER[cookingStyle] ?? 1.0;
    const factor = (grams / 100) * multiplier;
    return {
      proteinGrams: Number((matchedPreset.proteinPer100g * factor).toFixed(2)),
      carbsGrams: Number((matchedPreset.carbsPer100g * factor).toFixed(2)),
      fatGrams: Number((matchedPreset.fatPer100g * factor).toFixed(2)),
      macrosEstimated: false,
    };
  }

  return {
    proteinGrams: Number(
      (
        (totalKcal * MACRO_FALLBACK_RATIOS.PROTEIN_KCAL_SHARE) /
        MACRO_FALLBACK_RATIOS.KCAL_PER_GRAM_PROTEIN_CARBS
      ).toFixed(2)
    ),
    carbsGrams: Number(
      (
        (totalKcal * MACRO_FALLBACK_RATIOS.CARBS_KCAL_SHARE) /
        MACRO_FALLBACK_RATIOS.KCAL_PER_GRAM_PROTEIN_CARBS
      ).toFixed(2)
    ),
    fatGrams: Number(
      (
        (totalKcal * MACRO_FALLBACK_RATIOS.FAT_KCAL_SHARE) /
        MACRO_FALLBACK_RATIOS.KCAL_PER_GRAM_FAT
      ).toFixed(2)
    ),
    macrosEstimated: true,
  };
}

export class MealsService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly cache: CacheService
  ) {}

  async listMeals(userId: string, query: MealsQuery): Promise<MealLogDTO[]> {
    let start: Date;
    let end: Date;

    if (query.from && query.to) {
      start = dayRangeFromKey(query.from).start;
      end = dayRangeFromKey(query.to).end;
      if (start > end) {
        throw new BadRequestError("Start date cannot be after end date.");
      }
      const spanDays = (end.getTime() - start.getTime()) / 86_400_000;
      if (spanDays > 366) {
        throw new BadRequestError("Date range cannot exceed 366 days.");
      }
    } else {
      let target = query.date;
      if (!target) {
        const user = await this.prisma.user.findUnique({
          where: { id: userId },
          select: { timezone: true },
        });
        target = getTodayDateKey(user?.timezone ?? DEFAULT_TIMEZONE);
      }
      const range = dayRangeFromKey(target);
      start = range.start;
      end = range.end;
    }

    const meals = await this.prisma.mealLog.findMany({
      where: {
        userId,
        date: { gte: start, lte: end },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    });

    return meals.map(toMealLogDTO);
  }

  async createMeal(userId: string, data: CreateMealBody): Promise<MealLogDTO> {
    const [food, user] = await Promise.all([
      this.prisma.foodItem.findFirst({
        where: {
          id: data.foodItemId,
          isActive: true,
        },
        select: {
          id: true,
          name: true,
          category: true,
          kcalPer100g: true,
          proteinPer100g: true,
          carbsPer100g: true,
          fatPer100g: true,
          thumbUrl: true,
          imageUrl: true,
        },
      }),
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { role: true, dailyCalorieGoal: true, timezone: true },
      }),
    ]);

    if (!food) {
      throw new NotFoundError("Selected food item was not found or is archived.");
    }

    const userTimezone = user?.timezone ?? DEFAULT_TIMEZONE;
    let eatenAtDate: Date | null = null;
    let resolvedDateKey: string;
    let resolvedSlot: MealPeriod;

    if (data.eatenAt) {
      eatenAtDate = new Date(data.eatenAt);
      resolvedSlot = resolveMealSlot(eatenAtDate, userTimezone);
      resolvedDateKey = getTodayDateKey(userTimezone, eatenAtDate);
    } else {
      resolvedDateKey = data.date ?? getTodayDateKey(userTimezone);
      resolvedSlot =
        data.slot ?? data.period ?? resolveMealSlot(new Date(), userTimezone);
    }

    const totalKcal = calculateMealCalories(
      data.grams,
      food.kcalPer100g,
      data.cookingStyle as CookingStyle
    );
    const macros = computeMacroSnapshot(
      data.grams,
      totalKcal,
      food,
      data.cookingStyle as CookingStyle
    );

    const meal = await this.prisma.mealLog.create({
      data: {
        userId,
        foodItemId: food.id,
        date: parseCalendarDate(resolvedDateKey),
        eatenAt: eatenAtDate,
        period: resolvedSlot,
        foodName: food.name,
        foodImageUrl: food.thumbUrl ?? food.imageUrl ?? null,
        category: food.category || inferFoodCategory(food.name),
        grams: data.grams,
        kcalPer100g: food.kcalPer100g,
        totalKcal,
        proteinGrams: macros.proteinGrams,
        carbsGrams: macros.carbsGrams,
        fatGrams: macros.fatGrams,
        macrosEstimated: macros.macrosEstimated,
        cookingStyle: data.cookingStyle,
        notes: data.notes || null,
      },
    });

    await Promise.all([
      bumpCacheVersion(this.cache, cacheKeys.dashboardStatsVersion(userId)),
      this.cache.del(cacheKeys.userProfile(userId)),
    ]);

    if (user) {
      void awardEligibleBadges(this.prisma, {
        id: userId,
        role: user.role,
        dailyCalorieGoal: user.dailyCalorieGoal,
        timezone: user.timezone,
      }).catch(() => undefined);
    }

    return toMealLogDTO(meal);
  }

  async updateMeal(
    userId: string,
    id: string,
    updates: UpdateMealBody
  ): Promise<MealLogDTO> {
    const existing = await this.prisma.mealLog.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      throw new NotFoundError(MEAL_MESSAGES.NOT_FOUND);
    }

    let resolvedFood: {
      id: string;
      name: string;
      category: string;
      kcalPer100g: number;
      proteinPer100g: number;
      carbsPer100g: number;
      fatPer100g: number;
      thumbUrl: string | null;
      imageUrl: string | null;
    } | null = null;

    const foodChanged = Boolean(
      updates.foodItemId && updates.foodItemId !== existing.foodItemId
    );

    if (foodChanged && updates.foodItemId) {
      resolvedFood = await this.prisma.foodItem.findFirst({
        where: { id: updates.foodItemId, isActive: true },
        select: {
          id: true,
          name: true,
          category: true,
          kcalPer100g: true,
          proteinPer100g: true,
          carbsPer100g: true,
          fatPer100g: true,
          thumbUrl: true,
          imageUrl: true,
        },
      });
      if (!resolvedFood) {
        throw new NotFoundError("Selected food item was not found or is archived.");
      }
    }

    const nextGrams = updates.grams ?? existing.grams;
    const prevCookingStyle = existing.cookingStyle as CookingStyle;
    const nextCookingStyle = (updates.cookingStyle ??
      existing.cookingStyle) as CookingStyle;
    const gramsChanged = updates.grams !== undefined && updates.grams !== existing.grams;
    const styleChanged =
      updates.cookingStyle !== undefined &&
      updates.cookingStyle !== existing.cookingStyle;

    const nextKcalPer100g = resolvedFood
      ? resolvedFood.kcalPer100g
      : existing.kcalPer100g;
    const nextFoodName = resolvedFood ? resolvedFood.name : existing.foodName;
    const nextTotalKcal =
      foodChanged || gramsChanged || styleChanged
        ? calculateMealCalories(nextGrams, nextKcalPer100g, nextCookingStyle)
        : existing.totalKcal;

    let macros: {
      proteinGrams: number;
      carbsGrams: number;
      fatGrams: number;
      macrosEstimated: boolean;
    };

    if (resolvedFood) {
      macros = computeMacroSnapshot(
        nextGrams,
        nextTotalKcal,
        resolvedFood,
        nextCookingStyle
      );
    } else if (!gramsChanged && !styleChanged && existing.proteinGrams != null && existing.carbsGrams != null && existing.fatGrams != null) {
      macros = {
        proteinGrams: existing.proteinGrams,
        carbsGrams: existing.carbsGrams,
        fatGrams: existing.fatGrams,
        macrosEstimated: Boolean(existing.macrosEstimated),
      };
    } else if (
      existing.proteinGrams != null &&
      existing.carbsGrams != null &&
      existing.fatGrams != null &&
      existing.grams > 0
    ) {
      const prevMult = COOKING_STYLE_MULTIPLIER[prevCookingStyle] ?? 1.0;
      const nextMult = COOKING_STYLE_MULTIPLIER[nextCookingStyle] ?? 1.0;
      const ratio = (nextGrams / existing.grams) * (nextMult / prevMult);
      macros = {
        proteinGrams: Number((existing.proteinGrams * ratio).toFixed(2)),
        carbsGrams: Number((existing.carbsGrams * ratio).toFixed(2)),
        fatGrams: Number((existing.fatGrams * ratio).toFixed(2)),
        macrosEstimated: Boolean(existing.macrosEstimated),
      };
    } else {
      macros = computeMacroSnapshot(
        nextGrams,
        nextTotalKcal,
        null,
        nextCookingStyle
      );
    }

    let nextEatenAt: Date | null | undefined = existing.eatenAt;
    let nextDate = updates.date ? parseCalendarDate(updates.date) : existing.date;
    let nextPeriod = (updates.slot ?? updates.period ?? existing.period) as MealPeriod;

    if (updates.eatenAt !== undefined) {
      if (updates.eatenAt === null) {
        nextEatenAt = null;
      } else {
        const user = await this.prisma.user.findUnique({
          where: { id: userId },
          select: { timezone: true },
        });
        const tz = user?.timezone ?? DEFAULT_TIMEZONE;
        const parsedEatenAt = new Date(updates.eatenAt);
        nextEatenAt = parsedEatenAt;
        nextPeriod = resolveMealSlot(parsedEatenAt, tz);
        nextDate = parseCalendarDate(getTodayDateKey(tz, parsedEatenAt));
      }
    }

    const updated = await this.prisma.mealLog.update({
      where: { id: existing.id },
      data: {
        foodItemId: resolvedFood ? resolvedFood.id : existing.foodItemId,
        date: nextDate,
        eatenAt: nextEatenAt,
        period: nextPeriod,
        foodName: nextFoodName,
        foodImageUrl: resolvedFood
          ? resolvedFood.thumbUrl ?? resolvedFood.imageUrl ?? null
          : existing.foodImageUrl,
        category: resolvedFood ? resolvedFood.category : existing.category,
        grams: nextGrams,
        kcalPer100g: nextKcalPer100g,
        totalKcal: nextTotalKcal,
        proteinGrams: macros.proteinGrams,
        carbsGrams: macros.carbsGrams,
        fatGrams: macros.fatGrams,
        macrosEstimated: macros.macrosEstimated,
        cookingStyle: nextCookingStyle,
        notes: updates.notes !== undefined ? updates.notes || null : existing.notes,
      },
    });

    await Promise.all([
      bumpCacheVersion(this.cache, cacheKeys.dashboardStatsVersion(userId)),
      this.cache.del(cacheKeys.userProfile(userId)),
    ]);

    return toMealLogDTO(updated);
  }

  async deleteMeal(userId: string, id: string): Promise<DeleteMealResult> {
    const existing = await this.prisma.mealLog.findFirst({
      where: { id, userId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundError(MEAL_MESSAGES.NOT_FOUND);
    }

    await this.prisma.mealLog.delete({ where: { id: existing.id } });
    await Promise.all([
      bumpCacheVersion(this.cache, cacheKeys.dashboardStatsVersion(userId)),
      this.cache.del(cacheKeys.userProfile(userId)),
    ]);

    return { deleted: true, id: existing.id };
  }
}
