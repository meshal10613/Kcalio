import { MEAL_SLOT_KEYS } from "../../lib/nutrition";

export const MEAL_PERIOD_VALUES = MEAL_SLOT_KEYS;

export const MEAL_LIMITS = {
  FOOD_NAME_MAX: 120,
  CATEGORY_MAX: 60,
  GRAMS_MIN: 1,
  GRAMS_MAX: 5000,
  KCAL_MAX: 1000,
  NOTES_MAX: 300,
} as const;

export const MEAL_MESSAGES = {
  NOT_FOUND: "Meal entry not found.",
} as const;
