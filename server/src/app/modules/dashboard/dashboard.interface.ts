import type { z } from "zod";
import type {
  categoryBreakdownItemSchema,
  dailyTrendPointSchema,
  dashboardStatsQuerySchema,
  dashboardStatsResponseSchema,
  stackedMealPeriodRowSchema,
} from "./dashboard.validation";

export type DashboardStatsQuery = z.infer<typeof dashboardStatsQuerySchema>;
export type DashboardStatsResponse = z.infer<typeof dashboardStatsResponseSchema>;
export type StackedMealPeriodRow = z.infer<typeof stackedMealPeriodRowSchema>;
export type CategoryBreakdownItem = z.infer<typeof categoryBreakdownItemSchema>;
export type DailyTrendPoint = z.infer<typeof dailyTrendPointSchema>;
