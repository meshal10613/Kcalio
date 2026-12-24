import type {
  ActivityLevel,
  AppLanguage,
  DietaryPreference,
  FitnessGoal,
  Gender,
  Role,
  ThemePreference,
  UserStatus,
} from "@/types/enum";

export interface PersonalizedRecommendations {
  recommendedCalories: number;
  bmr: number | null;
  tdee: number | null;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  dailyWaterGoalMl: number;
  remainingWeightKg: number | null;
  weightDirection: "lose" | "gain" | "maintain";
  suggestedMealPlan: Array<{
    slot: string;
    label: string;
    targetKcal: number;
    portionGrams: number;
  }>;
  foodAlternatives: Array<{
    category: string;
    primary: string;
    alternative: string;
  }>;
  guidanceKeys: string[];
}

export interface DailyStreaksSummary {
  workoutStreak: number;
  calorieStreak: number;
  perfectDayStreak: number;
  todayStatus: {
    date: string;
    workoutCompleted: boolean;
    calorieWithinGoal: boolean;
    perfectDay: boolean;
    totalPlannedWorkouts: number;
    completedWorkouts: number;
    totalIntakeKcal: number;
    dailyCalorieGoal: number;
  };
}

export interface MilestoneBadgeDTO {
  key: string;
  title: string;
  description: string;
  category: "workout" | "calorie" | "perfect" | "metrics";
  tier: "bronze" | "silver" | "gold";
  earned: boolean;
  earnedAt: string | null;
}

export interface PublicUserProfile {
  name: string;
  username: string;
  avatar: string | null;
  gender: Gender | null;
  dailyCalorieGoal: number;
  streaks: DailyStreaksSummary | null;
  badges: MilestoneBadgeDTO[];
  stats: {
    totalWorkoutsCompleted: number;
    totalMealsLogged: number;
    memberSince: string;
  };
}

export interface AdminMonitorStats {
  overview: {
    totalUsers: number;
    activeUsers: number;
    pendingUsers: number;
    blockedUsers: number;
    totalGlobalFoods: number;
    pendingFoodRequests: number;
    totalExercises: number;
    totalMealsLoggedToday: number;
    totalWorkoutsCompletedToday: number;
  };
  usersByStatus: Array<{ status: string; count: number }>;
  requestsByStatus: Array<{ status: string; count: number }>;
  dailyActivity: Array<{
    date: string;
    label: string;
    mealsLogged: number;
    workoutsCompleted: number;
  }>;
  topFoodCategories: Array<{ category: string; count: number }>;
}

export interface UserProfile {
  id: string;
  name: string;
  username?: string | null;
  email: string;
  role: Role;
  status: UserStatus;
  isProfilePublic?: boolean;
  phoneNumber: string | null;
  dateOfBirth: string | null;
  age: number | null;
  height: number | null;
  weight: number | null;
  gender: Gender | null;
  avatar: string | null;
  dailyCalorieGoal: number;
  fitnessGoal?: FitnessGoal;
  targetWeight?: number | null;
  activityLevel?: ActivityLevel;
  dietaryPreference?: DietaryPreference;
  preferredLanguage?: AppLanguage;
  themePreference?: ThemePreference;
  recommendations?: PersonalizedRecommendations;
  timezone?: string;
  mustChangePassword: boolean;
  needsOnboarding?: boolean;
  streaks?: DailyStreaksSummary | null;
  badges?: MilestoneBadgeDTO[];
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminUserSummary {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: UserStatus;
  phoneNumber: string | null;
  dateOfBirth: string | null;
  age: number | null;
  height: number | null;
  weight: number | null;
  gender: Gender | null;
  avatar: string | null;
  dailyCalorieGoal: number;
  activeSessionCount: number;
  createdAt?: string;
  updatedAt?: string;
}
