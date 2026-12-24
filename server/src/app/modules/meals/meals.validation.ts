import { z } from "zod";
import { CookingStyle, isValidCalendarDate } from "../../lib/nutrition";
import { cookingStyleSchema } from "../foods/foods.validation";
import { MEAL_LIMITS, MEAL_PERIOD_VALUES } from "./meals.constant";

export const mealPeriodSchema = z.enum(MEAL_PERIOD_VALUES);

export const mealSlotDefinitionSchema = z.object({
  key: mealPeriodSchema,
  label: z.string(),
  startHour: z.number().int(),
  endHour: z.number().int(),
  timeRange: z.string(),
  color: z.string(),
});

export const mealLogDtoSchema = z.object({
  id: z.string(),
  userId: z.string(),
  foodItemId: z.string().nullable().optional(),
  date: z.string(),
  eatenAt: z.string().nullable().optional(),
  slot: mealPeriodSchema,
  period: mealPeriodSchema,
  foodName: z.string(),
  foodImageUrl: z.string().nullable().optional(),
  category: z.string(),
  grams: z.number(),
  kcalPer100g: z.number(),
  totalKcal: z.number(),
  proteinGrams: z.number().nullable().optional(),
  carbsGrams: z.number().nullable().optional(),
  fatGrams: z.number().nullable().optional(),
  macrosEstimated: z.boolean().optional(),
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
  date: calendarDateSchema.optional(),
  eatenAt: z.string().datetime({ offset: true }).optional(),
  slot: mealPeriodSchema.optional(),
  period: mealPeriodSchema.optional(),
  foodItemId: z.string().uuid("Please select a valid food from the catalog."),
  grams: z.coerce
    .number()
    .min(MEAL_LIMITS.GRAMS_MIN, "Portion must be at least 1g.")
    .max(MEAL_LIMITS.GRAMS_MAX, "Portion cannot exceed 5,000g."),
  cookingStyle: cookingStyleSchema.default(CookingStyle.STANDARD),
  notes: z
    .string()
    .trim()
    .max(MEAL_LIMITS.NOTES_MAX, "Notes cannot exceed 300 characters.")
    .optional(),
});

export const updateMealBodySchema = z.object({
  date: calendarDateSchema.optional(),
  eatenAt: z.string().datetime({ offset: true }).nullable().optional(),
  slot: mealPeriodSchema.optional(),
  period: mealPeriodSchema.optional(),
  foodItemId: z.string().uuid("Invalid food ID format.").optional(),
  grams: z.coerce
    .number()
    .min(MEAL_LIMITS.GRAMS_MIN, "Portion must be at least 1g.")
    .max(MEAL_LIMITS.GRAMS_MAX, "Portion cannot exceed 5,000g.")
    .optional(),
  cookingStyle: cookingStyleSchema.optional(),
  notes: z
    .string()
    .trim()
    .max(MEAL_LIMITS.NOTES_MAX, "Notes cannot exceed 300 characters.")
    .optional(),
});

export const mealIdParamsSchema = z.object({
  id: z.string().uuid("Invalid meal ID format."),
});

export const mealSlotsResponseSchema = z.object({
  slots: z.array(mealSlotDefinitionSchema),
});

export const mealsListResponseSchema = z.object({
  meals: z.array(mealLogDtoSchema),
  slots: z.array(mealSlotDefinitionSchema).optional(),
});

export const mealResponseSchema = z.object({
  meal: mealLogDtoSchema,
});

export const deleteMealResponseSchema = z.object({
  deleted: z.literal(true),
  id: z.string(),
});
