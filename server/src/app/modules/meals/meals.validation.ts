import { z } from "zod";
import { isValidCalendarDate } from "../../lib/nutrition";
import { cookingStyleSchema } from "../foods/foods.validation";
import { MEAL_LIMITS, MEAL_PERIOD_VALUES } from "./meals.constant";

export const mealPeriodSchema = z.enum(MEAL_PERIOD_VALUES);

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

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.")
  .refine((val) => isValidCalendarDate(val), "Invalid calendar date.");

export const mealsQuerySchema = z.object({
  date: calendarDateSchema.optional(),
  from: calendarDateSchema.optional(),
  to: calendarDateSchema.optional(),
});

export const createMealBodySchema = z.object({
  date: calendarDateSchema,
  period: mealPeriodSchema,
  foodName: z
    .string()
    .trim()
    .min(1, "Food name is required.")
    .max(MEAL_LIMITS.FOOD_NAME_MAX, "Food name is too long."),
  category: z.string().trim().max(MEAL_LIMITS.CATEGORY_MAX).optional(),
  grams: z.coerce
    .number()
    .min(MEAL_LIMITS.GRAMS_MIN, "Portion must be at least 1g.")
    .max(MEAL_LIMITS.GRAMS_MAX, "Portion cannot exceed 5,000g."),
  kcalPer100g: z.coerce
    .number()
    .min(0, "kcal/100g cannot be negative.")
    .max(MEAL_LIMITS.KCAL_MAX, "kcal/100g cannot exceed 1,000."),
  cookingStyle: cookingStyleSchema.default("STANDARD"),
  notes: z
    .string()
    .trim()
    .max(MEAL_LIMITS.NOTES_MAX, "Notes cannot exceed 300 characters.")
    .optional(),
});

export const updateMealBodySchema = createMealBodySchema.partial();

export const mealIdParamsSchema = z.object({
  id: z.string().uuid("Invalid meal ID format."),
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
