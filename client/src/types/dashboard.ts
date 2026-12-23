import type { MealSlotKey } from "@/types/enum";
import type { MealSlotDefinition } from "@/types/meal";

export interface PeriodStackedSegment {
  key: string;
  foodName: string;
  kcal: number;
  color: string;
}

export interface StackedMealPeriodRow {
  slot: MealSlotKey;
  label: string;
  timeRange: string;
  color: string;
  totalKcal: number;
  segments: PeriodStackedSegment[];
  [foodKey: string]: string | number | PeriodStackedSegment[];
}

export interface SlotSubtotalItem {
  key: MealSlotKey;
  label: string;
  timeRange: string;
  color: string;
  totalKcal: number;
  mealCount: number;
}

export interface CategoryBreakdownItem {
  category: string;
  kcal: number;
  percentage: number;
  count: number;
  color: string;
}

export interface DailyTrendPoint {
  date: string;
  label: string;
  totalKcal: number;
  burnedKcal: number;
  goal: number;
  slotTotals: Record<string, number>;
}

export interface DashboardStatsResponse {
  date: string;
  dailyCalorieGoal: number;
  totalKcal: number;
  caloriesBurnedToday: number;
  plannedBurnKcalToday: number;
  completedWorkoutsCount: number;
  plannedWorkoutsCount: number;
  netKcal: number;
  remainingAfterWorkouts: number;
  previousDayTotalKcal: number;
  remainingKcal: number;
  percentOfGoal: number;
  slots: MealSlotDefinition[];
  slotSubtotals: SlotSubtotalItem[];
  macrosEstimate: {
    proteinGrams: number;
    carbsGrams: number;
    fatGrams: number;
    estimated?: boolean;
  };
  stackedPeriods: {
    rows: StackedMealPeriodRow[];
    foodKeys: Array<{ key: string; label: string; color: string }>;
  };
  categoryBreakdown: CategoryBreakdownItem[];
  weeklyTrend: DailyTrendPoint[];
  mealCount: number;
}
