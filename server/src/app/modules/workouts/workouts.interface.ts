import type { z } from "zod";
import type {
  addSplitRoutineBodySchema,
  catalogExerciseDtoSchema,
  catalogQuerySchema,
  createCatalogExerciseBodySchema,
  createWorkoutExerciseBodySchema,
  createWorkoutLogBodySchema,
  updateCatalogExerciseBodySchema,
  updateWorkoutLogBodySchema,
  workoutDailyResponseSchema,
  workoutExerciseDtoSchema,
  workoutIdParamsSchema,
  workoutLogDtoSchema,
  workoutsQuerySchema,
} from "./workouts.validation";

export type CatalogQuery = z.infer<typeof catalogQuerySchema>;
export type CatalogExerciseDTO = z.infer<typeof catalogExerciseDtoSchema>;
export type CreateCatalogExerciseBody = z.infer<
  typeof createCatalogExerciseBodySchema
>;
export type UpdateCatalogExerciseBody = z.infer<
  typeof updateCatalogExerciseBodySchema
>;
export type WorkoutsQuery = z.infer<typeof workoutsQuerySchema>;
export type CreateWorkoutExerciseBody = z.infer<
  typeof createWorkoutExerciseBodySchema
>;
export type CreateWorkoutLogBody = z.infer<typeof createWorkoutLogBodySchema>;
export type UpdateWorkoutLogBody = z.infer<typeof updateWorkoutLogBodySchema>;
export type AddSplitRoutineBody = z.infer<typeof addSplitRoutineBodySchema>;
export type WorkoutIdParams = z.infer<typeof workoutIdParamsSchema>;
export type WorkoutExerciseDTO = z.infer<typeof workoutExerciseDtoSchema>;
export type WorkoutLogDTO = z.infer<typeof workoutLogDtoSchema>;
export type WorkoutDailyResponse = z.infer<typeof workoutDailyResponseSchema>;

export interface DeleteWorkoutResult {
  deleted: true;
  id: string;
}
