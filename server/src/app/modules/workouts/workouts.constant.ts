import {
  WorkoutAnimationKey,
  WorkoutEnvironment,
  WorkoutMeasureType,
  WorkoutSplit,
} from "../../lib/nutrition";

export const WORKOUT_MEASURE_TYPE_VALUES = Object.values(WorkoutMeasureType) as [
  WorkoutMeasureType,
  ...WorkoutMeasureType[],
];
export const WORKOUT_ENVIRONMENT_VALUES = Object.values(WorkoutEnvironment) as [
  WorkoutEnvironment,
  ...WorkoutEnvironment[],
];

export const WORKOUT_SPLIT_VALUES = Object.values(WorkoutSplit) as [
  WorkoutSplit,
  ...WorkoutSplit[],
];

export const WORKOUT_ANIMATION_KEYS = Object.values(WorkoutAnimationKey) as [
  WorkoutAnimationKey,
  ...WorkoutAnimationKey[],
];

export const WORKOUT_CACHE_TTL_SECONDS = 300;

export const WORKOUT_LIMITS = {
  NAME_MAX: 100,
  SPLIT_NAME_MAX: 60,
  MUSCLE_MAX: 80,
  SETS_MIN: 1,
  SETS_MAX: 30,
  REPS_MIN: 1,
  REPS_MAX: 500,
  KCAL_PER_SET_MIN: 1,
  KCAL_PER_SET_MAX: 250,
  NOTES_MAX: 300,
} as const;

export const WORKOUT_MESSAGES = {
  EXERCISE_NOT_FOUND: "Workout exercise preset not found.",
  LOG_NOT_FOUND: "Daily workout entry not found.",
  SPLIT_EMPTY: "No exercises found for this workout split yet.",
} as const;

export const DEFAULT_STARTER_EXERCISES = [
  {
    name: "Standard Push-Ups",
    environment: WorkoutEnvironment.HOME,
    split: WorkoutSplit.CHEST_DAY,
    targetMuscle: "Chest, Front Delts & Triceps",
    defaultSets: 4,
    defaultReps: 15,
    kcalPerSet: 16,
    animationKey: WorkoutAnimationKey.PUSHUP,
  },
  {
    name: "Incline Dumbbell Press",
    environment: WorkoutEnvironment.GYM,
    split: WorkoutSplit.CHEST_DAY,
    targetMuscle: "Upper Chest & Shoulders",
    defaultSets: 4,
    defaultReps: 12,
    kcalPerSet: 22,
    animationKey: WorkoutAnimationKey.PRESS,
  },
  {
    name: "Bodyweight & Barbell Squats",
    environment: WorkoutEnvironment.GYM,
    split: WorkoutSplit.LEG_DAY,
    targetMuscle: "Quads, Glutes & Hamstrings",
    defaultSets: 4,
    defaultReps: 12,
    kcalPerSet: 28,
    animationKey: WorkoutAnimationKey.SQUAT,
  },
  {
    name: "Walking Forward Lunges",
    environment: WorkoutEnvironment.HOME,
    split: WorkoutSplit.LEG_DAY,
    targetMuscle: "Quads, Glutes & Balance",
    defaultSets: 3,
    defaultReps: 14,
    kcalPerSet: 24,
    animationKey: WorkoutAnimationKey.LUNGE,
  },
  {
    name: "Bent-Over Rows / Pull-Ups",
    environment: WorkoutEnvironment.GYM,
    split: WorkoutSplit.BACK_DAY,
    targetMuscle: "Lats, Rhomboids & Mid Back",
    defaultSets: 4,
    defaultReps: 12,
    kcalPerSet: 23,
    animationKey: WorkoutAnimationKey.PULL,
  },
  {
    name: "Overhead Shoulder Press",
    environment: WorkoutEnvironment.GYM,
    split: WorkoutSplit.SHOULDER_DAY,
    targetMuscle: "Deltoids & Upper Triceps",
    defaultSets: 3,
    defaultReps: 12,
    kcalPerSet: 19,
    animationKey: WorkoutAnimationKey.PRESS,
  },
  {
    name: "Dumbbell Bicep Curls",
    environment: WorkoutEnvironment.GYM,
    split: WorkoutSplit.ARM_DAY,
    targetMuscle: "Biceps & Forearms",
    defaultSets: 3,
    defaultReps: 14,
    kcalPerSet: 14,
    animationKey: WorkoutAnimationKey.CURL,
  },
  {
    name: "Forearm Core Plank Hold",
    environment: WorkoutEnvironment.HOME,
    split: WorkoutSplit.CORE_ABS,
    targetMuscle: "Transverse Abs & Lower Back",
    defaultSets: 3,
    defaultReps: 1,
    measureType: WorkoutMeasureType.SECONDS,
    defaultDurationSeconds: 45,
    kcalPerSet: 14,
    animationKey: WorkoutAnimationKey.PLANK,
  },
  {
    name: "High-Knee Jumping Jacks",
    environment: WorkoutEnvironment.HOME,
    split: WorkoutSplit.CARDIO_HIIT,
    targetMuscle: "Cardiorespiratory & Calves",
    defaultSets: 4,
    defaultReps: 1,
    measureType: WorkoutMeasureType.SECONDS,
    defaultDurationSeconds: 30,
    kcalPerSet: 32,
    animationKey: WorkoutAnimationKey.CARDIO,
  },
  {
    name: "Full-Body Burpee Flow",
    environment: WorkoutEnvironment.HOME,
    split: WorkoutSplit.FULL_BODY,
    targetMuscle: "Total Body Conditioning",
    defaultSets: 3,
    defaultReps: 12,
    kcalPerSet: 34,
    animationKey: WorkoutAnimationKey.FULL_BODY,
  },
  {
    name: "Push Circuit (Chest & Triceps)",
    environment: WorkoutEnvironment.HOME,
    split: WorkoutSplit.PUSH,
    targetMuscle: "Chest, Shoulders & Triceps",
    defaultSets: 4,
    defaultReps: 12,
    kcalPerSet: 22,
    animationKey: WorkoutAnimationKey.PUSHUP,
  },
  {
    name: "Pull Circuit (Back & Biceps)",
    environment: WorkoutEnvironment.HOME,
    split: WorkoutSplit.PULL,
    targetMuscle: "Upper Back, Lats & Biceps",
    defaultSets: 4,
    defaultReps: 12,
    kcalPerSet: 21,
    animationKey: WorkoutAnimationKey.PULL,
  },
] as const;
