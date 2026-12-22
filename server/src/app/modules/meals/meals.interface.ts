import type { z } from "zod";
import type {
  createMealBodySchema,
  mealIdParamsSchema,
  mealLogDtoSchema,
  mealsQuerySchema,
  updateMealBodySchema,
} from "./meals.validation";

export type MealsQuery = z.infer<typeof mealsQuerySchema>;
export type CreateMealBody = z.infer<typeof createMealBodySchema>;
export type UpdateMealBody = z.infer<typeof updateMealBodySchema>;
export type MealIdParams = z.infer<typeof mealIdParamsSchema>;
export type MealLogDTO = z.infer<typeof mealLogDtoSchema>;

export interface DeleteMealResult {
  deleted: true;
  id: string;
}
