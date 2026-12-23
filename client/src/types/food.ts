import type { CookingStyle } from "@/types/enum";

export type FoodRequestStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface FoodItemDTO {
  id: string;
  createdById: string | null;
  name: string;
  normalizedName: string;
  category: string;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  defaultCookingStyle: CookingStyle;
  imageUrl: string | null;
  thumbUrl: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FoodRequestDTO {
  id: string;
  requesterId: string;
  requesterName?: string;
  requesterEmail?: string;
  name: string;
  normalizedName: string;
  category: string | null;
  note: string | null;
  suggestedKcalPer100g: number | null;
  suggestedProteinPer100g: number | null;
  suggestedCarbsPer100g: number | null;
  suggestedFatPer100g: number | null;
  suggestedCookingStyle: CookingStyle | null;
  imageUrl: string | null;
  thumbUrl: string | null;
  status: FoodRequestStatus;
  reviewedById: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
  foodItemId: string | null;
  createdAt: string;
  updatedAt: string;
}
