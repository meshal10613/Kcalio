import type { z } from "zod";
import type {
  adminFoodRequestsQuerySchema,
  adminFoodsQuerySchema,
  approveFoodRequestBodySchema,
  createFoodItemBodySchema,
  createFoodRequestBodySchema,
  foodItemDtoSchema,
  foodRequestDtoSchema,
  foodsQuerySchema,
  rejectFoodRequestBodySchema,
  updateFoodItemBodySchema,
} from "./foods.validation";

export type FoodItemDTO = z.infer<typeof foodItemDtoSchema>;
export type FoodRequestDTO = z.infer<typeof foodRequestDtoSchema>;
export type FoodsQuery = z.infer<typeof foodsQuerySchema>;
export type AdminFoodsQuery = z.infer<typeof adminFoodsQuerySchema>;
export type CreateFoodItemBody = z.infer<typeof createFoodItemBodySchema>;
export type UpdateFoodItemBody = z.infer<typeof updateFoodItemBodySchema>;
export type CreateFoodRequestBody = z.infer<typeof createFoodRequestBodySchema>;
export type AdminFoodRequestsQuery = z.infer<typeof adminFoodRequestsQuerySchema>;
export type ApproveFoodRequestBody = z.infer<typeof approveFoodRequestBodySchema>;
export type RejectFoodRequestBody = z.infer<typeof rejectFoodRequestBodySchema>;
