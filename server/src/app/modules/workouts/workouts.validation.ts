import { z } from "zod";
import {
  isValidCalendarDate,
  WorkoutAnimationKey,
  WorkoutEnvironment,
  WorkoutMeasureType,
  WorkoutSplit,
} from "../../lib/nutrition";
import { WORKOUT_LIMITS } from "./workouts.constant";

export const workoutSplitSchema = z.nativeEnum(WorkoutSplit);
export const workoutMeasureTypeSchema = z.nativeEnum(WorkoutMeasureType);
export const workoutEnvironmentSchema = z.nativeEnum(WorkoutEnvironment);
export const workoutAnimationKeySchema = z.nativeEnum(WorkoutAnimationKey);

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.")
  .refine((val) => isValidCalendarDate(val), "Invalid calendar date.");

export const catalogExerciseDtoSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  environment: workoutEnvironmentSchema,
  split: workoutSplitSchema,
  muscles: z.string(),
  equipment: z.string(),
  level: z.string(),
  measureType: workoutMeasureTypeSchema,
  defaultSets: z.number().int(),
  defaultReps: z.number().int(),
  defaultDurationSeconds: z.number().int().nullable(),
  kcalPerSet: z.number(),
  cues: z.array(z.string()),
  animationKey: z.string(),
  videoPath: z.string().nullable(),
  posterPath: z.string().nullable(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const catalogQuerySchema = z.object({
  environment: workoutEnvironmentSchema.optional(),
  split: workoutSplitSchema.optional(),
  search: z.string().trim().max(100).optional(),
  includeArchived: z.enum(["true", "false"]).optional(),
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const createCatalogExerciseBodySchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/, "Slug must use lowercase letters, numbers, and hyphens."),
  name: z.string().trim().min(1).max(WORKOUT_LIMITS.NAME_MAX),
  environment: workoutEnvironmentSchema.default(WorkoutEnvironment.HOME),
  split: workoutSplitSchema.default(WorkoutSplit.FULL_BODY),
  muscles: z.string().trim().min(1).max(160),
  equipment: z.string().trim().min(1).max(80).default("bodyweight"),
  level: z.string().trim().min(1).max(40).default("beginner"),
  measureType: workoutMeasureTypeSchema.default(WorkoutMeasureType.REPS),
  defaultSets: z.coerce.number().int().min(1).max(30).default(3),
  defaultReps: z.coerce.number().int().min(1).max(500).default(12),
  defaultDurationSeconds: z.coerce.number().int().min(1).max(3600).nullable().optional(),
  kcalPerSet: z.coerce.number().min(1).max(250).default(16),
  cues: z.array(z.string().trim().min(1).max(240)).max(6).default([]),
  animationKey: workoutAnimationKeySchema.default(WorkoutAnimationKey.FULL_BODY),
  videoPath: z.string().trim().max(240).nullable().optional(),
  posterPath: z.string().trim().max(240).nullable().optional(),
});

export const updateCatalogExerciseBodySchema = z.object({
  name: z.string().trim().min(1).max(WORKOUT_LIMITS.NAME_MAX).optional(),
  environment: workoutEnvironmentSchema.optional(),
  split: workoutSplitSchema.optional(),
  muscles: z.string().trim().min(1).max(160).optional(),
  equipment: z.string().trim().min(1).max(80).optional(),
  level: z.string().trim().min(1).max(40).optional(),
  measureType: workoutMeasureTypeSchema.optional(),
  defaultSets: z.coerce.number().int().min(1).max(30).optional(),
  defaultReps: z.coerce.number().int().min(1).max(500).optional(),
  defaultDurationSeconds: z.coerce.number().int().min(1).max(3600).nullable().optional(),
  kcalPerSet: z.coerce.number().min(1).max(250).optional(),
  cues: z.array(z.string().trim().min(1).max(240)).max(6).optional(),
  animationKey: workoutAnimationKeySchema.optional(),
  videoPath: z.string().trim().max(240).nullable().optional(),
  posterPath: z.string().trim().max(240).nullable().optional(),
  isActive: z.boolean().optional(),
});

export const catalogExercisesListResponseSchema = z.object({
  exercises: z.array(catalogExerciseDtoSchema),
  nextCursor: z.string().nullable(),
});

export const catalogExerciseResponseSchema = z.object({
  exercise: catalogExerciseDtoSchema,
});

export const workoutExerciseDtoSchema = z.object({
  id: z.string(),
  userId: z.string(),
  name: z.string(),
  environment: workoutEnvironmentSchema.optional(),
  split: workoutSplitSchema,
  customSplitName: z.string().nullable(),
  targetMuscle: z.string(),
  defaultSets: z.number().int(),
  defaultReps: z.number().int(),
  measureType: workoutMeasureTypeSchema.optional(),
  defaultDurationSeconds: z.number().int().nullable().optional(),
  kcalPerSet: z.number(),
  animationKey: z.string(),
  videoPath: z.string().nullable().optional(),
  posterPath: z.string().nullable().optional(),
  createdAt: z.string(),
});

export const createWorkoutExerciseBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Exercise name is required.")
    .max(WORKOUT_LIMITS.NAME_MAX, "Exercise name is too long."),
  environment: workoutEnvironmentSchema.default(WorkoutEnvironment.HOME),
  split: workoutSplitSchema.default(WorkoutSplit.FULL_BODY),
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
  measureType: workoutMeasureTypeSchema.default(WorkoutMeasureType.REPS),
  defaultDurationSeconds: z.coerce
    .number()
    .int()
    .min(1, "Duration must be at least 1 second.")
    .max(3600, "Duration cannot exceed 3,600 seconds.")
    .nullable()
    .optional(),
  kcalPerSet: z.coerce
    .number()
    .min(WORKOUT_LIMITS.KCAL_PER_SET_MIN, "Burn rate must be at least 1 kcal/set.")
    .max(WORKOUT_LIMITS.KCAL_PER_SET_MAX, "Burn rate cannot exceed 250 kcal/set.")
    .default(18),
  animationKey: workoutAnimationKeySchema.default(WorkoutAnimationKey.FULL_BODY),
});

export const workoutLogDtoSchema = z.object({
  id: z.string(),
  userId: z.string(),
  exerciseId: z.string().nullable().optional(),
  date: z.string(),
  environment: workoutEnvironmentSchema.optional(),
  split: workoutSplitSchema,
  customSplitName: z.string().nullable(),
  exerciseName: z.string(),
  targetMuscle: z.string(),
  sets: z.number().int(),
  reps: z.number().int(),
  measureType: workoutMeasureTypeSchema.optional(),
  durationSeconds: z.number().int().nullable().optional(),
  kcalPerSet: z.number(),
  caloriesBurned: z.number().int(),
  completed: z.boolean(),
  completedSetIndices: z.array(z.number().int()).optional(),
  completedAt: z.string().nullable(),
  sortOrder: z.number().int().optional(),
  animationKey: z.string(),
  videoPath: z.string().nullable().optional(),
  posterPath: z.string().nullable().optional(),
  notes: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const workoutsQuerySchema = z.object({
  date: calendarDateSchema.optional(),
});

export const createWorkoutLogBodySchema = z.object({
  date: calendarDateSchema,
  exerciseId: z.string().uuid().optional(),
  environment: workoutEnvironmentSchema.default(WorkoutEnvironment.HOME),
  split: workoutSplitSchema.default(WorkoutSplit.FULL_BODY),
  customSplitName: z
    .string()
    .trim()
    .max(WORKOUT_LIMITS.SPLIT_NAME_MAX)
    .optional(),
  exerciseName: z
    .string()
    .trim()
    .min(1, "Exercise name is required.")
    .max(WORKOUT_LIMITS.NAME_MAX)
    .optional(),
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
    .max(WORKOUT_LIMITS.REPS_MAX)
    .default(1),
  measureType: workoutMeasureTypeSchema.default(WorkoutMeasureType.REPS),
  durationSeconds: z.coerce
    .number()
    .int()
    .min(1)
    .max(3600)
    .nullable()
    .optional(),
  kcalPerSet: z.coerce
    .number()
    .min(WORKOUT_LIMITS.KCAL_PER_SET_MIN)
    .max(WORKOUT_LIMITS.KCAL_PER_SET_MAX),
  completed: z.boolean().optional().default(false),
  animationKey: workoutAnimationKeySchema.default(WorkoutAnimationKey.FULL_BODY),
  videoPath: z.string().trim().max(240).nullable().optional(),
  posterPath: z.string().trim().max(240).nullable().optional(),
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
  measureType: workoutMeasureTypeSchema.optional(),
  durationSeconds: z.coerce
    .number()
    .int()
    .min(1)
    .max(3600)
    .nullable()
    .optional(),
  kcalPerSet: z.coerce
    .number()
    .min(WORKOUT_LIMITS.KCAL_PER_SET_MIN)
    .max(WORKOUT_LIMITS.KCAL_PER_SET_MAX)
    .optional(),
  completed: z.boolean().optional(),
  completedSetIndices: z.array(z.number().int().min(0).max(29)).max(30).optional(),
  notes: z.string().trim().max(WORKOUT_LIMITS.NOTES_MAX).nullable().optional(),
});

export const reorderWorkoutLogsBodySchema = z.object({
  date: calendarDateSchema,
  orderedIds: z.array(z.string().uuid()).min(1).max(100),
});

export const reorderWorkoutLogsResponseSchema = z.object({
  updatedCount: z.number().int(),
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
  skippedCount: z.number().int(),
  logs: z.array(workoutLogDtoSchema),
});

export const deleteWorkoutResponseSchema = z.object({
  deleted: z.literal(true),
  id: z.string(),
});

export const weeklyScheduleItemSchema = z.object({
  dayOfWeek: z.coerce.number().int().min(0).max(6),
  split: workoutSplitSchema.nullable(),
  isRestDay: z.boolean().default(false),
  customName: z.string().trim().max(60).nullable().optional(),
});

export const updateWeeklyScheduleBodySchema = z.object({
  days: z.array(weeklyScheduleItemSchema).min(1).max(7),
});

export const weeklyScheduleResponseSchema = z.object({
  days: z.array(
    z.object({
      dayOfWeek: z.number().int().min(0).max(6),
      split: workoutSplitSchema.nullable(),
      isRestDay: z.boolean(),
      customName: z.string().nullable(),
    })
  ),
});

export const syncGithubExercisesResponseSchema = z.object({
  syncedCount: z.number().int(),
});
