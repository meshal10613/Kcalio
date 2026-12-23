import type { CookingStyle, MealPeriod, MealSlotKey } from "@/types/enum";

export interface MealSlotDefinition {
  key: MealSlotKey;
  label: string;
  startHour: number;
  endHour: number;
  timeRange: string;
  color: string;
}

export interface MealLogDTO {
  id: string;
  userId: string;
  foodItemId?: string | null;
  date: string;
  eatenAt?: string | null;
  slot?: MealSlotKey;
  period: MealPeriod;
  foodName: string;
  foodImageUrl?: string | null;
  category: string;
  grams: number;
  kcalPer100g: number;
  totalKcal: number;
  proteinGrams?: number | null;
  carbsGrams?: number | null;
  fatGrams?: number | null;
  macrosEstimated?: boolean;
  cookingStyle: CookingStyle;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}
