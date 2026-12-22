import type { MealPeriod } from "@/types/enum";

export interface PeriodStackedSegment {
  key: string;
  foodName: string;
  kcal: number;
  color: string;
}

export interface StackedMealPeriodRow {
  period: MealPeriod;
  label: string;
  totalKcal: number;
  segments: PeriodStackedSegment[];
  [foodKey: string]: string | number | PeriodStackedSegment[];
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
  morning: number;
  midday: number;
  afternoon: number;
  evening: number;
  snack: number;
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
  subtotals: {
    MORNING: number;
    MIDDAY: number;
    AFTERNOON: number;
    EVENING: number;
    SNACK: number;
    afternoonAndSnacks: number;
  };
  macrosEstimate: {
    proteinGrams: number;
    carbsGrams: number;
    fatGrams: number;
  };
  stackedPeriods: {
    rows: StackedMealPeriodRow[];
    foodKeys: Array<{ key: string; label: string; color: string }>;
  };
  categoryBreakdown: CategoryBreakdownItem[];
  weeklyTrend: DailyTrendPoint[];
  mealCount: number;
}
