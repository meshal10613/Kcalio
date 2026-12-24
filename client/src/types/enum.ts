export enum Role {
  USER = "USER",
  ADMIN = "ADMIN",
}

export enum UserStatus {
  PENDING = "PENDING",
  ACTIVE = "ACTIVE",
  BLOCKED = "BLOCKED",
}

export enum Gender {
  MAN = "MAN",
  WOMAN = "WOMAN",
}

export enum MealPeriod {
  MIDNIGHT_SNACK = "MIDNIGHT_SNACK",
  PRE_DAWN = "PRE_DAWN",
  BREAKFAST = "BREAKFAST",
  MORNING_SNACK = "MORNING_SNACK",
  LUNCH = "LUNCH",
  AFTERNOON_SNACK = "AFTERNOON_SNACK",
  DINNER = "DINNER",
  SUPPER = "SUPPER",
}

export type MealSlotKey = MealPeriod;
export const MealSlotKey = MealPeriod;

export enum CookingStyle {
  LIGHT_JHOL = "LIGHT_JHOL",
  STANDARD = "STANDARD",
  RICH_BHUNA = "RICH_BHUNA",
}

export enum WorkoutSplit {
  CHEST_DAY = "CHEST_DAY",
  BACK_DAY = "BACK_DAY",
  LEG_DAY = "LEG_DAY",
  SHOULDER_DAY = "SHOULDER_DAY",
  ARM_DAY = "ARM_DAY",
  CORE_ABS = "CORE_ABS",
  FULL_BODY = "FULL_BODY",
  CARDIO_HIIT = "CARDIO_HIIT",
  PUSH = "PUSH",
  PULL = "PULL",
  CUSTOM = "CUSTOM",
}

export enum WorkoutMeasureType {
  REPS = "REPS",
  SECONDS = "SECONDS",
}

export enum WorkoutEnvironment {
  HOME = "HOME",
  GYM = "GYM",
}

export enum FoodRequestStatus {
  PENDING = "PENDING",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
}

export enum WorkoutAnimationKey {
  PUSHUP = "pushup",
  PRESS = "press",
  SQUAT = "squat",
  LUNGE = "lunge",
  PULL = "pull",
  CURL = "curl",
  PLANK = "plank",
  CARDIO = "cardio",
  FULL_BODY = "full_body",
}

export enum MetricRange {
  D7 = "7d",
  D30 = "30d",
  D90 = "90d",
  ALL = "all",
}

export enum FitnessGoal {
  LOSE_WEIGHT = "LOSE_WEIGHT",
  GAIN_WEIGHT = "GAIN_WEIGHT",
  GAIN_MUSCLE = "GAIN_MUSCLE",
  BODY_RECOMPOSITION = "BODY_RECOMPOSITION",
  MAINTAIN_WEIGHT = "MAINTAIN_WEIGHT",
  IMPROVE_FITNESS = "IMPROVE_FITNESS",
}

export enum ActivityLevel {
  SEDENTARY = "SEDENTARY",
  LIGHT = "LIGHT",
  MODERATE = "MODERATE",
  ACTIVE = "ACTIVE",
  VERY_ACTIVE = "VERY_ACTIVE",
}

export enum DietaryPreference {
  BALANCED = "BALANCED",
  HIGH_PROTEIN = "HIGH_PROTEIN",
  LOW_CARB = "LOW_CARB",
  VEGETARIAN = "VEGETARIAN",
  HALAL_TRADITIONAL = "HALAL_TRADITIONAL",
}

export enum AppLanguage {
  EN = "en",
  BN = "bn",
}

export enum ThemePreference {
  LIGHT = "light",
  DARK = "dark",
  SYSTEM = "system",
}
