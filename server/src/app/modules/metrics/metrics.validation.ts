import { z } from "zod";
import { getTodayDateKey, isValidCalendarDate } from "../../lib/nutrition";
import { METRIC_HISTORY_RANGES, METRIC_LIMITS } from "./metrics.constant";

export const metricRangeSchema = z.enum(METRIC_HISTORY_RANGES).default("30d");

export const metricsHistoryQuerySchema = z.object({
  range: metricRangeSchema.optional(),
});

export const upsertBodyMetricBodySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.")
    .refine((val) => isValidCalendarDate(val), "Invalid calendar date.")
    .refine(
      (val) => val <= getTodayDateKey("Pacific/Kiritimati"),
      "Date cannot be in the future."
    ),
  weight: z.coerce
    .number()
    .min(METRIC_LIMITS.WEIGHT_MIN, "Weight must be at least 20 kg.")
    .max(METRIC_LIMITS.WEIGHT_MAX, "Weight cannot exceed 400 kg."),
  height: z.coerce
    .number()
    .min(METRIC_LIMITS.HEIGHT_MIN, "Height must be at least 50 cm.")
    .max(METRIC_LIMITS.HEIGHT_MAX, "Height cannot exceed 260 cm."),
  notes: z
    .string()
    .trim()
    .max(METRIC_LIMITS.NOTES_MAX, "Notes cannot exceed 300 characters.")
    .optional(),
});

export const metricIdParamsSchema = z.object({
  id: z.string().uuid("Invalid metric log ID format."),
});

export const bodyMetricLogDtoSchema = z.object({
  id: z.string(),
  userId: z.string(),
  date: z.string(),
  weight: z.number(),
  height: z.number(),
  bmi: z.number(),
  bmr: z.number().int().nullable(),
  notes: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const bodyMetricResponseSchema = z.object({
  metric: bodyMetricLogDtoSchema,
});

export const bodyMetricsHistoryResponseSchema = z.object({
  range: metricRangeSchema,
  entries: z.array(bodyMetricLogDtoSchema),
  summary: z.object({
    latestWeight: z.number().nullable(),
    latestHeight: z.number().nullable(),
    weightChange: z.number().nullable(),
    heightChange: z.number().nullable(),
    latestBmi: z.number().nullable(),
    latestBmr: z.number().int().nullable(),
    minWeight: z.number().nullable(),
    maxWeight: z.number().nullable(),
    totalEntries: z.number().int(),
  }),
});

export const deleteMetricResponseSchema = z.object({
  deleted: z.literal(true),
  id: z.string(),
});
