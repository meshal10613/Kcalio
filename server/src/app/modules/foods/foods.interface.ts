import type { z } from "zod";
import type {
  createFoodItemBodySchema,
  foodIdParamsSchema,
  foodItemDtoSchema,
} from "./foods.validation";

export type CreateFoodItemBody = z.infer<typeof createFoodItemBodySchema>;
export type FoodIdParams = z.infer<typeof foodIdParamsSchema>;
export type FoodItemDTO = z.infer<typeof foodItemDtoSchema>;

export interface DeleteFoodResult {
  deleted: true;
  id: string;
}
