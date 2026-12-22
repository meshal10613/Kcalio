export const DEFAULT_FOOD_CATEGORY = "Home-Cooked Meals";

export const COOKING_STYLE_VALUES = [
  "LIGHT_JHOL",
  "STANDARD",
  "RICH_BHUNA",
] as const;

export const FOOD_LIMITS = {
  NAME_MAX: 120,
  CATEGORY_MAX: 60,
  KCAL_MAX: 1000,
  MACRO_MAX: 100,
} as const;

export const FOOD_MESSAGES = {
  NOT_FOUND: "Food preset not found.",
} as const;
