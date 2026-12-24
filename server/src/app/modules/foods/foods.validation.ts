import { z } from "zod";
import { CookingStyle, FoodRequestStatus } from "../../lib/nutrition";
import { FOOD_LIMITS } from "./foods.constant";

export const cookingStyleSchema = z.nativeEnum(CookingStyle);
export const foodRequestStatusSchema = z.nativeEnum(FoodRequestStatus);

export const foodItemDtoSchema = z.object({
  id: z.string(),
  createdById: z.string().nullable(),
  categoryId: z.string().nullable().optional(),
  name: z.string(),
  normalizedName: z.string(),
  category: z.string(),
  kcalPer100g: z.number(),
  proteinPer100g: z.number(),
  carbsPer100g: z.number(),
  fatPer100g: z.number(),
  defaultCookingStyle: cookingStyleSchema,
  imageUrl: z.string().nullable(),
  thumbUrl: z.string().nullable(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const foodRequestDtoSchema = z.object({
  id: z.string(),
  requesterId: z.string(),
  requesterName: z.string().optional(),
  requesterEmail: z.string().optional(),
  name: z.string(),
  normalizedName: z.string(),
  category: z.string().nullable(),
  note: z.string().nullable(),
  suggestedKcalPer100g: z.number().nullable(),
  suggestedProteinPer100g: z.number().nullable(),
  suggestedCarbsPer100g: z.number().nullable(),
  suggestedFatPer100g: z.number().nullable(),
  suggestedCookingStyle: cookingStyleSchema.nullable(),
  imageUrl: z.string().nullable(),
  thumbUrl: z.string().nullable(),
  status: foodRequestStatusSchema,
  reviewedById: z.string().nullable(),
  reviewedAt: z.string().nullable(),
  rejectionReason: z.string().nullable(),
  foodItemId: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const foodsQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  category: z.string().trim().max(60).optional(),
  cursor: z.string().uuid().optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(FOOD_LIMITS.PAGE_MAX_LIMIT)
    .optional(),
});

export const adminFoodsQuerySchema = foodsQuerySchema.extend({
  needsImage: z.enum(["true", "false"]).optional(),
  includeArchived: z.enum(["true", "false"]).optional(),
});

export const createFoodItemBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Food name is required.")
    .max(FOOD_LIMITS.NAME_MAX, "Food name is too long."),
  category: z.string().trim().max(FOOD_LIMITS.CATEGORY_MAX).optional(),
  categoryId: z.string().uuid().nullable().optional(),
  kcalPer100g: z.coerce
    .number()
    .min(0, "kcal/100g cannot be negative.")
    .max(FOOD_LIMITS.KCAL_MAX, "kcal/100g cannot exceed 1,000."),
  proteinPer100g: z.coerce.number().min(0).max(FOOD_LIMITS.MACRO_MAX).default(0),
  carbsPer100g: z.coerce.number().min(0).max(FOOD_LIMITS.MACRO_MAX).default(0),
  fatPer100g: z.coerce.number().min(0).max(FOOD_LIMITS.MACRO_MAX).default(0),
  defaultCookingStyle: cookingStyleSchema.default(CookingStyle.STANDARD),
});

export const updateFoodItemBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Food name is required.")
    .max(FOOD_LIMITS.NAME_MAX, "Food name is too long.")
    .optional(),
  category: z.string().trim().max(FOOD_LIMITS.CATEGORY_MAX).optional(),
  categoryId: z.string().uuid().nullable().optional(),
  kcalPer100g: z.coerce
    .number()
    .min(0, "kcal/100g cannot be negative.")
    .max(FOOD_LIMITS.KCAL_MAX, "kcal/100g cannot exceed 1,000.")
    .optional(),
  proteinPer100g: z.coerce.number().min(0).max(FOOD_LIMITS.MACRO_MAX).optional(),
  carbsPer100g: z.coerce.number().min(0).max(FOOD_LIMITS.MACRO_MAX).optional(),
  fatPer100g: z.coerce.number().min(0).max(FOOD_LIMITS.MACRO_MAX).optional(),
  defaultCookingStyle: cookingStyleSchema.optional(),
  isActive: z
    .union([
      z.boolean(),
      z.enum(["true", "false"]).transform((v) => v === "true"),
    ])
    .optional(),
});

export const createFoodRequestBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Food name is required.")
    .max(FOOD_LIMITS.NAME_MAX, "Food name is too long."),
  category: z.string().trim().max(FOOD_LIMITS.CATEGORY_MAX).optional(),
  categoryId: z.string().uuid().nullable().optional(),
  note: z.string().trim().max(FOOD_LIMITS.NOTE_MAX).optional(),
  suggestedKcalPer100g: z.coerce
    .number()
    .min(0)
    .max(FOOD_LIMITS.KCAL_MAX)
    .optional(),
  suggestedProteinPer100g: z.coerce
    .number()
    .min(0)
    .max(FOOD_LIMITS.MACRO_MAX)
    .optional(),
  suggestedCarbsPer100g: z.coerce
    .number()
    .min(0)
    .max(FOOD_LIMITS.MACRO_MAX)
    .optional(),
  suggestedFatPer100g: z.coerce
    .number()
    .min(0)
    .max(FOOD_LIMITS.MACRO_MAX)
    .optional(),
  suggestedCookingStyle: cookingStyleSchema.optional(),
});

export const adminFoodRequestsQuerySchema = z.object({
  status: foodRequestStatusSchema.optional(),
  cursor: z.string().uuid().optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(FOOD_LIMITS.PAGE_MAX_LIMIT)
    .optional(),
});

export const approveFoodRequestBodySchema = createFoodItemBodySchema;

export const rejectFoodRequestBodySchema = z.object({
  rejectionReason: z
    .string()
    .trim()
    .min(
      FOOD_LIMITS.REJECTION_REASON_MIN,
      "Please provide a short reason for rejection."
    )
    .max(FOOD_LIMITS.REJECTION_REASON_MAX, "Rejection reason is too long."),
});

export const foodIdParamsSchema = z.object({
  id: z.string().uuid("Invalid food ID format."),
});

export const foodsListResponseSchema = z.object({
  foods: z.array(foodItemDtoSchema),
  nextCursor: z.string().nullable(),
});

export const foodResponseSchema = z.object({
  food: foodItemDtoSchema,
});

export const archiveFoodResponseSchema = z.object({
  archived: z.literal(true),
  id: z.string(),
});

export const foodRequestsListResponseSchema = z.object({
  requests: z.array(foodRequestDtoSchema),
  nextCursor: z.string().nullable().optional(),
});

export const foodRequestResponseSchema = z.object({
  request: foodRequestDtoSchema,
});

export const approveFoodRequestResponseSchema = z.object({
  request: foodRequestDtoSchema,
  food: foodItemDtoSchema,
});
