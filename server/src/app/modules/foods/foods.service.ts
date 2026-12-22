import { CACHE_TTL, cacheKeys, type CacheService } from "../../lib/cache";
import { NotFoundError } from "../../lib/errors";
import { inferFoodCategory, type CookingStyle } from "../../lib/nutrition";
import type { PrismaClient } from "../../generated/prisma/client";
import { FOOD_MESSAGES } from "./foods.constant";
import type {
  CreateFoodItemBody,
  DeleteFoodResult,
  FoodItemDTO,
} from "./foods.interface";

function toFoodItemDTO(food: {
  id: string;
  userId: string;
  name: string;
  category: string;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  defaultCookingStyle: string;
  createdAt: Date;
}): FoodItemDTO {
  return {
    id: food.id,
    userId: food.userId,
    name: food.name,
    category: food.category,
    kcalPer100g: food.kcalPer100g,
    proteinPer100g: food.proteinPer100g,
    carbsPer100g: food.carbsPer100g,
    fatPer100g: food.fatPer100g,
    defaultCookingStyle: food.defaultCookingStyle as CookingStyle,
    createdAt: food.createdAt.toISOString(),
  };
}

export class FoodsService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly cache: CacheService
  ) {}

  async listFoods(userId: string): Promise<FoodItemDTO[]> {
    const cacheKey = cacheKeys.foodsList(userId);
    const cached = await this.cache.get<FoodItemDTO[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const foods = await this.prisma.foodItem.findMany({
      where: { userId },
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });

    const dtos = foods.map(toFoodItemDTO);
    await this.cache.set(cacheKey, dtos, CACHE_TTL.FOODS_LIST_SECONDS);
    return dtos;
  }

  async upsertFood(userId: string, data: CreateFoodItemBody): Promise<FoodItemDTO> {
    const category = data.category || inferFoodCategory(data.name);

    const food = await this.prisma.foodItem.upsert({
      where: {
        userId_name: {
          userId,
          name: data.name,
        },
      },
      update: {
        category,
        kcalPer100g: data.kcalPer100g,
        proteinPer100g: data.proteinPer100g,
        carbsPer100g: data.carbsPer100g,
        fatPer100g: data.fatPer100g,
        defaultCookingStyle: data.defaultCookingStyle,
      },
      create: {
        userId,
        name: data.name,
        category,
        kcalPer100g: data.kcalPer100g,
        proteinPer100g: data.proteinPer100g,
        carbsPer100g: data.carbsPer100g,
        fatPer100g: data.fatPer100g,
        defaultCookingStyle: data.defaultCookingStyle,
      },
    });

    await Promise.all([
      this.cache.del(cacheKeys.foodsList(userId)),
      this.cache.delByPrefix(cacheKeys.dashboardStatsPrefix(userId)),
    ]);

    return toFoodItemDTO(food);
  }

  async deleteFood(userId: string, id: string): Promise<DeleteFoodResult> {
    const existing = await this.prisma.foodItem.findFirst({
      where: { id, userId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundError(FOOD_MESSAGES.NOT_FOUND);
    }

    await this.prisma.foodItem.delete({ where: { id: existing.id } });

    await Promise.all([
      this.cache.del(cacheKeys.foodsList(userId)),
      this.cache.delByPrefix(cacheKeys.dashboardStatsPrefix(userId)),
    ]);

    return { deleted: true, id: existing.id };
  }
}
