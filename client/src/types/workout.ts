import {
  WorkoutEnvironment,
  WorkoutMeasureType,
  type WorkoutAnimationKey,
  type WorkoutSplit,
} from "@/types/enum";

export { WorkoutEnvironment, WorkoutMeasureType };

export interface CatalogExercise {
  id: string;
  slug: string;
  name: string;
  environment: WorkoutEnvironment;
  split: WorkoutSplit;
  muscles: string;
  equipment: string;
  level: string;
  measureType: WorkoutMeasureType;
  defaultSets: number;
  defaultReps: number;
  defaultDurationSeconds: number | null;
  kcalPerSet: number;
  cues: string[];
  animationKey: WorkoutAnimationKey;
  videoPath: string | null;
  posterPath: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WeeklyScheduleDay {
  dayOfWeek: number;
  split: WorkoutSplit | null;
  isRestDay: boolean;
  customName: string | null;
}

export interface WorkoutExercise {
  id: string;
  userId: string;
  name: string;
  split: WorkoutSplit;
  customSplitName: string | null;
  targetMuscle: string;
  defaultSets: number;
  defaultReps: number;
  measureType?: WorkoutMeasureType;
  defaultDurationSeconds?: number | null;
  kcalPerSet: number;
  animationKey: WorkoutAnimationKey;
  createdAt: string;
}

export interface WorkoutLog {
  id: string;
  userId: string;
  date: string;
  split: WorkoutSplit;
  customSplitName: string | null;
  exerciseName: string;
  targetMuscle: string;
  sets: number;
  reps: number;
  measureType?: WorkoutMeasureType;
  durationSeconds?: number | null;
  kcalPerSet: number;
  caloriesBurned: number;
  completed: boolean;
  completedSetIndices?: number[];
  sortOrder?: number;
  completedAt: string | null;
  animationKey: WorkoutAnimationKey;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WorkoutDailySummary {
  totalPlannedKcal: number;
  totalBurnedKcal: number;
  completedCount: number;
  totalCount: number;
}

export interface WorkoutDailyResponse {
  date: string;
  logs: WorkoutLog[];
  summary: WorkoutDailySummary;
}

export interface CreateWorkoutExerciseRequest {
  name: string;
  split: WorkoutSplit;
  customSplitName?: string;
  targetMuscle: string;
  defaultSets: number;
  defaultReps: number;
  measureType?: WorkoutMeasureType;
  defaultDurationSeconds?: number | null;
  kcalPerSet: number;
  animationKey: WorkoutAnimationKey;
}

export interface CreateWorkoutLogRequest {
  date: string;
  exerciseId?: string;
  environment?: WorkoutEnvironment;
  split: WorkoutSplit;
  customSplitName?: string;
  exerciseName: string;
  targetMuscle: string;
  sets: number;
  reps: number;
  measureType?: WorkoutMeasureType;
  durationSeconds?: number | null;
  kcalPerSet: number;
  animationKey: WorkoutAnimationKey;
  videoPath?: string | null;
  posterPath?: string | null;
  completed?: boolean;
  notes?: string;
}

export interface AddSplitRoutineRequest {
  date: string;
  split: WorkoutSplit;
  customSplitName?: string;
}

export interface UpdateWorkoutLogRequest {
  sets?: number;
  reps?: number;
  measureType?: WorkoutMeasureType;
  durationSeconds?: number | null;
  kcalPerSet?: number;
  completed?: boolean;
  completedSetIndices?: number[];
  split?: WorkoutSplit;
  customSplitName?: string;
  notes?: string;
}

export interface ReorderWorkoutLogsRequest {
  date: string;
  orderedIds: string[];
}
