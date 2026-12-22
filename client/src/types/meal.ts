import type { CookingStyle, MealPeriod } from "@/types/enum";

export interface MealLogDTO {
  id: string;
  userId: string;
  date: string;
  period: MealPeriod;
  foodName: string;
  category: string;
  grams: number;
  kcalPer100g: number;
  totalKcal: number;
  cookingStyle: CookingStyle;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}
