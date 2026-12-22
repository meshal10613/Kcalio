import type { CookingStyle } from "@/types/enum";

export interface FoodItemDTO {
  id: string;
  userId: string;
  name: string;
  category: string;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  defaultCookingStyle: CookingStyle;
  createdAt: string;
}
