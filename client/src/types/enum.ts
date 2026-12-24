export type Role = "USER" | "ADMIN";

export type UserStatus = "PENDING" | "ACTIVE" | "BLOCKED";

export type Gender = "MAN" | "WOMAN";

export type MealPeriod =
  | "MIDNIGHT_SNACK"
  | "PRE_DAWN"
  | "BREAKFAST"
  | "MORNING_SNACK"
  | "LUNCH"
  | "AFTERNOON_SNACK"
  | "DINNER"
  | "SUPPER";

export type MealSlotKey = MealPeriod;

export type CookingStyle = "LIGHT_JHOL" | "STANDARD" | "RICH_BHUNA";

export type WorkoutSplit =
  | "CHEST_DAY"
  | "BACK_DAY"
  | "LEG_DAY"
  | "SHOULDER_DAY"
  | "ARM_DAY"
  | "CORE_ABS"
  | "FULL_BODY"
  | "CARDIO_HIIT"
  | "PUSH"
  | "PULL"
  | "CUSTOM";

export type WorkoutAnimationKey =
  | "pushup"
  | "press"
  | "squat"
  | "lunge"
  | "pull"
  | "curl"
  | "plank"
  | "cardio"
  | "full_body";

export type MetricRange = "7d" | "30d" | "90d" | "all";

export type FitnessGoal =
  | "LOSE_WEIGHT"
  | "GAIN_WEIGHT"
  | "GAIN_MUSCLE"
  | "BODY_RECOMPOSITION"
  | "MAINTAIN_WEIGHT"
  | "IMPROVE_FITNESS";

export type ActivityLevel =
  | "SEDENTARY"
  | "LIGHT"
  | "MODERATE"
  | "ACTIVE"
  | "VERY_ACTIVE";

export type DietaryPreference =
  | "BALANCED"
  | "HIGH_PROTEIN"
  | "LOW_CARB"
  | "VEGETARIAN"
  | "HALAL_TRADITIONAL";
