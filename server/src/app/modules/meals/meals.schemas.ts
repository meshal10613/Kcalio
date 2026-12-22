import { z } from "zod";
import { cookingStyleSchema } from "../foods/foods.schemas";

export const mealPeriodSchema = z.enum([
  "MORNING",
  "MIDDAY",
  "AFTERNOON",
  "EVENING",
  "SNACK",
]);

export const mealLogDtoSchema = z.object({
  id: z.string(),
  userId: z.string(),
  date: z.string(),
  period: mealPeriodSchema,
  foodName: z.string(),
  category: z.string(),
  grams: z.number(),
  kcalPer100g: z.number(),
  totalKcal: z.number(),
  cookingStyle: cookingStyleSchema,
  notes: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const mealsQuerySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.")
    .optional(),
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "From date must use YYYY-MM-DD format.")
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "To date must use YYYY-MM-DD format.")
    .optional(),
});

export const createMealBodySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format."),
  period: mealPeriodSchema,
  foodName: z
    .string()
    .trim()
    .min(1, "Food name is required.")
    .max(120, "Food name is too long."),
  category: z.string().trim().max(60).optional(),
  grams: z.coerce
    .number()
    .min(1, "Portion must be at least 1g.")
    .max(5000, "Portion cannot exceed 5,000g."),
  kcalPer100g: z.coerce
    .number()
    .min(0, "kcal/100g cannot be negative.")
    .max(1000, "kcal/100g cannot exceed 1,000."),
  cookingStyle: cookingStyleSchema.default("STANDARD"),
  notes: z.string().trim().max(300, "Notes cannot exceed 300 characters.").optional(),
});

export const updateMealBodySchema = createMealBodySchema.partial();

export const mealIdParamsSchema = z.object({
  id: z.string().min(1),
});

export const mealsListResponseSchema = z.object({
  meals: z.array(mealLogDtoSchema),
});

export const mealResponseSchema = z.object({
  meal: mealLogDtoSchema,
});

export const deleteMealResponseSchema = z.object({
  deleted: z.literal(true),
  id: z.string(),
});

export type MealsQuery = z.infer<typeof mealsQuerySchema>;
export type CreateMealBody = z.infer<typeof createMealBodySchema>;
export type UpdateMealBody = z.infer<typeof updateMealBodySchema>;
export type MealLogDTO = z.infer<typeof mealLogDtoSchema>;
