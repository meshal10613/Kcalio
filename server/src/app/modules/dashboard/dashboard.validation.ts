import { z } from "zod";
import { isValidCalendarDate } from "../../lib/nutrition";
import { mealPeriodSchema, mealSlotDefinitionSchema } from "../meals/meals.validation";

export const dashboardStatsQuerySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.")
    .refine((val) => isValidCalendarDate(val), "Invalid calendar date.")
    .optional(),
});

export const periodStackedSegmentSchema = z.object({
  key: z.string(),
  foodName: z.string(),
  kcal: z.number(),
  color: z.string(),
});

export const stackedMealPeriodRowSchema = z
  .object({
    slot: mealPeriodSchema,
    label: z.string(),
    timeRange: z.string(),
    color: z.string(),
    totalKcal: z.number(),
    segments: z.array(periodStackedSegmentSchema),
  })
  .catchall(z.union([z.string(), z.number(), z.array(periodStackedSegmentSchema)]));

export const slotSubtotalItemSchema = z.object({
  key: mealPeriodSchema,
  label: z.string(),
  timeRange: z.string(),
  color: z.string(),
  totalKcal: z.number(),
  mealCount: z.number().int(),
});

export const categoryBreakdownItemSchema = z.object({
  category: z.string(),
  kcal: z.number(),
  percentage: z.number(),
  count: z.number(),
  color: z.string(),
});

export const dailyTrendPointSchema = z.object({
  date: z.string(),
  label: z.string(),
  totalKcal: z.number(),
  burnedKcal: z.number(),
  goal: z.number(),
  slotTotals: z.record(z.string(), z.number()),
});

export const dashboardStatsResponseSchema = z.object({
  date: z.string(),
  dailyCalorieGoal: z.number(),
  totalKcal: z.number(),
  caloriesBurnedToday: z.number(),
  plannedBurnKcalToday: z.number(),
  completedWorkoutsCount: z.number(),
  plannedWorkoutsCount: z.number(),
  netKcal: z.number(),
  remainingAfterWorkouts: z.number(),
  previousDayTotalKcal: z.number(),
  remainingKcal: z.number(),
  percentOfGoal: z.number(),
  slots: z.array(mealSlotDefinitionSchema),
  slotSubtotals: z.array(slotSubtotalItemSchema),
  macrosEstimate: z.object({
    proteinGrams: z.number(),
    carbsGrams: z.number(),
    fatGrams: z.number(),
    estimated: z.boolean().optional(),
  }),
  stackedPeriods: z.object({
    rows: z.array(stackedMealPeriodRowSchema),
    foodKeys: z.array(
      z.object({
        key: z.string(),
        label: z.string(),
        color: z.string(),
      })
    ),
  }),
  categoryBreakdown: z.array(categoryBreakdownItemSchema),
  weeklyTrend: z.array(dailyTrendPointSchema),
  mealCount: z.number(),
});
