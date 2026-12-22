import { z } from "zod";
import { isValidCalendarDate } from "../../lib/nutrition";
import {
  WORKOUT_ANIMATION_KEYS,
  WORKOUT_LIMITS,
  WORKOUT_SPLIT_VALUES,
} from "./workouts.constant";

export const workoutSplitSchema = z.enum(WORKOUT_SPLIT_VALUES);
export const workoutAnimationKeySchema = z.enum(WORKOUT_ANIMATION_KEYS);

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.")
  .refine((val) => isValidCalendarDate(val), "Invalid calendar date.");

export const workoutExerciseDtoSchema = z.object({
  id: z.string(),
  userId: z.string(),
  name: z.string(),
  split: workoutSplitSchema,
  customSplitName: z.string().nullable(),
  targetMuscle: z.string(),
  defaultSets: z.number().int(),
  defaultReps: z.number().int(),
  kcalPerSet: z.number(),
  animationKey: z.string(),
  createdAt: z.string(),
});

export const createWorkoutExerciseBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Exercise name is required.")
    .max(WORKOUT_LIMITS.NAME_MAX, "Exercise name is too long."),
  split: workoutSplitSchema.default("FULL_BODY"),
  customSplitName: z
    .string()
    .trim()
    .max(WORKOUT_LIMITS.SPLIT_NAME_MAX, "Custom split name is too long.")
    .optional(),
  targetMuscle: z
    .string()
    .trim()
    .min(1, "Target muscle is required.")
    .max(WORKOUT_LIMITS.MUSCLE_MAX, "Target muscle label is too long.")
    .default("Full Body"),
  defaultSets: z.coerce
    .number()
    .int()
    .min(WORKOUT_LIMITS.SETS_MIN, "At least 1 set is required.")
    .max(WORKOUT_LIMITS.SETS_MAX, "Sets cannot exceed 30.")
    .default(3),
  defaultReps: z.coerce
    .number()
    .int()
    .min(WORKOUT_LIMITS.REPS_MIN, "At least 1 rep is required.")
    .max(WORKOUT_LIMITS.REPS_MAX, "Reps cannot exceed 500.")
    .default(12),
  kcalPerSet: z.coerce
    .number()
    .min(WORKOUT_LIMITS.KCAL_PER_SET_MIN, "Burn rate must be at least 1 kcal/set.")
    .max(WORKOUT_LIMITS.KCAL_PER_SET_MAX, "Burn rate cannot exceed 250 kcal/set.")
    .default(18),
  animationKey: workoutAnimationKeySchema.default("full_body"),
});

export const workoutLogDtoSchema = z.object({
  id: z.string(),
  userId: z.string(),
  date: z.string(),
  split: workoutSplitSchema,
  customSplitName: z.string().nullable(),
  exerciseName: z.string(),
  targetMuscle: z.string(),
  sets: z.number().int(),
  reps: z.number().int(),
  kcalPerSet: z.number(),
  caloriesBurned: z.number().int(),
  completed: z.boolean(),
  completedAt: z.string().nullable(),
  animationKey: z.string(),
  notes: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const workoutsQuerySchema = z.object({
  date: calendarDateSchema.optional(),
});

export const createWorkoutLogBodySchema = z.object({
  date: calendarDateSchema,
  split: workoutSplitSchema.default("FULL_BODY"),
  customSplitName: z
    .string()
    .trim()
    .max(WORKOUT_LIMITS.SPLIT_NAME_MAX)
    .optional(),
  exerciseName: z
    .string()
    .trim()
    .min(1, "Exercise name is required.")
    .max(WORKOUT_LIMITS.NAME_MAX),
  targetMuscle: z
    .string()
    .trim()
    .max(WORKOUT_LIMITS.MUSCLE_MAX)
    .default("Full Body"),
  sets: z.coerce
    .number()
    .int()
    .min(WORKOUT_LIMITS.SETS_MIN)
    .max(WORKOUT_LIMITS.SETS_MAX),
  reps: z.coerce
    .number()
    .int()
    .min(WORKOUT_LIMITS.REPS_MIN)
    .max(WORKOUT_LIMITS.REPS_MAX),
  kcalPerSet: z.coerce
    .number()
    .min(WORKOUT_LIMITS.KCAL_PER_SET_MIN)
    .max(WORKOUT_LIMITS.KCAL_PER_SET_MAX),
  completed: z.boolean().optional().default(false),
  animationKey: workoutAnimationKeySchema.default("full_body"),
  notes: z.string().trim().max(WORKOUT_LIMITS.NOTES_MAX).optional(),
});

export const updateWorkoutLogBodySchema = z.object({
  split: workoutSplitSchema.optional(),
  customSplitName: z
    .string()
    .trim()
    .max(WORKOUT_LIMITS.SPLIT_NAME_MAX)
    .nullable()
    .optional(),
  sets: z.coerce
    .number()
    .int()
    .min(WORKOUT_LIMITS.SETS_MIN)
    .max(WORKOUT_LIMITS.SETS_MAX)
    .optional(),
  reps: z.coerce
    .number()
    .int()
    .min(WORKOUT_LIMITS.REPS_MIN)
    .max(WORKOUT_LIMITS.REPS_MAX)
    .optional(),
  kcalPerSet: z.coerce
    .number()
    .min(WORKOUT_LIMITS.KCAL_PER_SET_MIN)
    .max(WORKOUT_LIMITS.KCAL_PER_SET_MAX)
    .optional(),
  completed: z.boolean().optional(),
  notes: z.string().trim().max(WORKOUT_LIMITS.NOTES_MAX).nullable().optional(),
});

export const addSplitRoutineBodySchema = z.object({
  date: calendarDateSchema,
  split: workoutSplitSchema,
  customSplitName: z
    .string()
    .trim()
    .max(WORKOUT_LIMITS.SPLIT_NAME_MAX)
    .optional(),
});

export const workoutIdParamsSchema = z.object({
  id: z.string().uuid("Invalid workout ID format."),
});

export const workoutExercisesListResponseSchema = z.object({
  exercises: z.array(workoutExerciseDtoSchema),
});

export const workoutExerciseResponseSchema = z.object({
  exercise: workoutExerciseDtoSchema,
});

export const workoutDailyResponseSchema = z.object({
  date: z.string(),
  logs: z.array(workoutLogDtoSchema),
  summary: z.object({
    totalPlannedKcal: z.number().int(),
    totalBurnedKcal: z.number().int(),
    completedCount: z.number().int(),
    totalCount: z.number().int(),
  }),
});

export const workoutLogResponseSchema = z.object({
  log: workoutLogDtoSchema,
});

export const addSplitRoutineResponseSchema = z.object({
  addedCount: z.number().int(),
  logs: z.array(workoutLogDtoSchema),
});

export const deleteWorkoutResponseSchema = z.object({
  deleted: z.literal(true),
  id: z.string(),
});
