import { z } from "zod";

export const cookingStyleSchema = z.enum(["LIGHT_JHOL", "STANDARD", "RICH_BHUNA"]);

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
    .max(120, "Food name is too long."),
  category: z.string().trim().max(60).default("Home-Cooked Meals"),
  kcalPer100g: z.coerce
    .number()
    .min(0, "kcal/100g cannot be negative.")
    .max(1000, "kcal/100g cannot exceed 1,000."),
  proteinPer100g: z.coerce.number().min(0).max(100).default(0),
  carbsPer100g: z.coerce.number().min(0).max(100).default(0),
  fatPer100g: z.coerce.number().min(0).max(100).default(0),
  defaultCookingStyle: cookingStyleSchema.default("STANDARD"),
});

export const foodIdParamsSchema = z.object({
  id: z.string().min(1),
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

export type CreateFoodItemBody = z.infer<typeof createFoodItemBodySchema>;
export type FoodItemDTO = z.infer<typeof foodItemDtoSchema>;
