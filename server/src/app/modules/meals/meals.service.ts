import { cacheKeys, type CacheService } from "../../lib/cache";
import { BadRequestError, NotFoundError } from "../../lib/errors";
import {
  calculateMealCalories,
  dayRangeFromKey,
  getTodayDateKey,
  inferFoodCategory,
  parseCalendarDate,
  toDateKey,
  type CookingStyle,
  type MealPeriod,
} from "../../lib/nutrition";
import type { PrismaClient } from "../../generated/prisma/client";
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
  date: Date;
  period: string;
  foodName: string;
  category: string;
  grams: number;
  kcalPer100g: number;
  totalKcal: number;
  cookingStyle: string;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}): MealLogDTO {
  return {
    id: meal.id,
    userId: meal.userId,
    date: toDateKey(meal.date),
    period: meal.period as MealPeriod,
    foodName: meal.foodName,
    category: meal.category,
    grams: meal.grams,
    kcalPer100g: meal.kcalPer100g,
    totalKcal: meal.totalKcal,
    cookingStyle: meal.cookingStyle as CookingStyle,
    notes: meal.notes,
    createdAt: meal.createdAt.toISOString(),
    updatedAt: meal.updatedAt.toISOString(),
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
      const target = query.date || getTodayDateKey();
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
    const matchedPreset = await this.prisma.foodItem.findFirst({
      where: {
        userId,
        name: { equals: data.foodName, mode: "insensitive" },
      },
      select: { category: true },
    });

    const resolvedCategory =
      data.category?.trim() ||
      matchedPreset?.category ||
      inferFoodCategory(data.foodName);

    const totalKcal = calculateMealCalories(
      data.grams,
      data.kcalPer100g,
      data.cookingStyle as CookingStyle
    );

    const meal = await this.prisma.mealLog.create({
      data: {
        userId,
        date: parseCalendarDate(data.date),
        period: data.period,
        foodName: data.foodName,
        category: resolvedCategory,
        grams: data.grams,
        kcalPer100g: data.kcalPer100g,
        totalKcal,
        cookingStyle: data.cookingStyle,
        notes: data.notes || null,
      },
    });

    await this.cache.delByPrefix(cacheKeys.dashboardStatsPrefix(userId));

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

    const nextGrams = updates.grams ?? existing.grams;
    const nextKcalPer100g = updates.kcalPer100g ?? existing.kcalPer100g;
    const nextCookingStyle = (updates.cookingStyle ??
      existing.cookingStyle) as CookingStyle;
    const nextFoodName = updates.foodName ?? existing.foodName;
    const nextTotalKcal = calculateMealCalories(
      nextGrams,
      nextKcalPer100g,
      nextCookingStyle
    );

    const updated = await this.prisma.mealLog.update({
      where: { id: existing.id },
      data: {
        date: updates.date ? parseCalendarDate(updates.date) : existing.date,
        period: updates.period ?? existing.period,
        foodName: nextFoodName,
        category:
          updates.category?.trim() ||
          (updates.foodName ? inferFoodCategory(nextFoodName) : existing.category),
        grams: nextGrams,
        kcalPer100g: nextKcalPer100g,
        totalKcal: nextTotalKcal,
        cookingStyle: nextCookingStyle,
        notes: updates.notes !== undefined ? updates.notes || null : existing.notes,
      },
    });

    await this.cache.delByPrefix(cacheKeys.dashboardStatsPrefix(userId));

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
    await this.cache.delByPrefix(cacheKeys.dashboardStatsPrefix(userId));

    return { deleted: true, id: existing.id };
  }
}
