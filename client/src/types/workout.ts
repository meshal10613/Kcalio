import type { WorkoutAnimationKey, WorkoutSplit } from "@/types/enum";

export interface WorkoutExercise {
  id: string;
  userId: string;
  name: string;
  split: WorkoutSplit;
  customSplitName: string | null;
  targetMuscle: string;
  defaultSets: number;
  defaultReps: number;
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
  kcalPerSet: number;
  caloriesBurned: number;
  completed: boolean;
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
  kcalPerSet: number;
  animationKey: WorkoutAnimationKey;
}

export interface CreateWorkoutLogRequest {
  date: string;
  split: WorkoutSplit;
  customSplitName?: string;
  exerciseName: string;
  targetMuscle: string;
  sets: number;
  reps: number;
  kcalPerSet: number;
  animationKey: WorkoutAnimationKey;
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
  kcalPerSet?: number;
  completed?: boolean;
  split?: WorkoutSplit;
  customSplitName?: string;
  notes?: string;
}
