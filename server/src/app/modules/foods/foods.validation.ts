import { z } from "zod";
import {
  COOKING_STYLE_VALUES,
  DEFAULT_FOOD_CATEGORY,
  FOOD_LIMITS,
} from "./foods.constant";

export const cookingStyleSchema = z.enum(COOKING_STYLE_VALUES);

export const foodItemDtoSchema = z.object({
  id: z.string(),
  userId: z.string(),
  name: z.string(),
  category: z.string(),
  kcalPer100g: z.number(),
  proteinPer100g: z.number(),
  carbsPer100g: z.number(),
  fatPer100g: z.number(),
  defaultCookingStyle: cookingStyleSchema,
  createdAt: z.string(),
});

export const createFoodItemBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Food name is required.")
    .max(FOOD_LIMITS.NAME_MAX, "Food name is too long."),
  category: z
    .string()
    .trim()
    .max(FOOD_LIMITS.CATEGORY_MAX)
    .default(DEFAULT_FOOD_CATEGORY),
  kcalPer100g: z.coerce
    .number()
    .min(0, "kcal/100g cannot be negative.")
    .max(FOOD_LIMITS.KCAL_MAX, "kcal/100g cannot exceed 1,000."),
  proteinPer100g: z.coerce.number().min(0).max(FOOD_LIMITS.MACRO_MAX).default(0),
  carbsPer100g: z.coerce.number().min(0).max(FOOD_LIMITS.MACRO_MAX).default(0),
  fatPer100g: z.coerce.number().min(0).max(FOOD_LIMITS.MACRO_MAX).default(0),
  defaultCookingStyle: cookingStyleSchema.default("STANDARD"),
});

export const foodIdParamsSchema = z.object({
  id: z.string().uuid("Invalid food ID format."),
});

export const foodsListResponseSchema = z.object({
  foods: z.array(foodItemDtoSchema),
});

export const foodResponseSchema = z.object({
  food: foodItemDtoSchema,
});

export const deleteFoodResponseSchema = z.object({
  deleted: z.literal(true),
  id: z.string(),
});
