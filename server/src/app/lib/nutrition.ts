import {
  Role,
  UserStatus,
  Gender,
  MealPeriod,
  CookingStyle,
  WorkoutSplit,
  WorkoutMeasureType,
  WorkoutEnvironment,
  FoodRequestStatus,
  FitnessGoal,
  ActivityLevel,
  DietaryPreference,
} from "../../generated/prisma/enums.js";

export {
  Role,
  UserStatus,
  Gender,
  MealPeriod,
  CookingStyle,
  WorkoutSplit,
  WorkoutMeasureType,
  WorkoutEnvironment,
  FoodRequestStatus,
  FitnessGoal,
  ActivityLevel,
  DietaryPreference,
};

export enum AppLanguage {
  EN = "en",
  BN = "bn",
}

export enum ThemePreference {
  LIGHT = "light",
  DARK = "dark",
  SYSTEM = "system",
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

export type MealSlotKey = MealPeriod;
export const MealSlotKey = MealPeriod;

export interface MealSlotDefinition {
  key: MealSlotKey;
  label: string;
  startHour: number;
  endHour: number;
  timeRange: string;
  color: string;
}

export const MEAL_SLOTS: readonly MealSlotDefinition[] = [
  {
    key: MealPeriod.MIDNIGHT_SNACK,
    label: "Midnight snack",
    startHour: 0,
    endHour: 3,
    timeRange: "00:00-03:00",
    color: "#6366f1",
  },
  {
    key: MealPeriod.PRE_DAWN,
    label: "Pre-dawn / Sehri",
    startHour: 3,
    endHour: 6,
    timeRange: "03:00-06:00",
    color: "#8b5cf6",
  },
  {
    key: MealPeriod.BREAKFAST,
    label: "Breakfast",
    startHour: 6,
    endHour: 9,
    timeRange: "06:00-09:00",
    color: "#f59e0b",
  },
  {
    key: MealPeriod.MORNING_SNACK,
    label: "Mid-morning snack",
    startHour: 9,
    endHour: 12,
    timeRange: "09:00-12:00",
    color: "#14b8a6",
  },
  {
    key: MealPeriod.LUNCH,
    label: "Lunch",
    startHour: 12,
    endHour: 15,
    timeRange: "12:00-15:00",
    color: "#0ea5e9",
  },
  {
    key: MealPeriod.AFTERNOON_SNACK,
    label: "Afternoon snack",
    startHour: 15,
    endHour: 18,
    timeRange: "15:00-18:00",
    color: "#10b981",
  },
  {
    key: MealPeriod.DINNER,
    label: "Dinner",
    startHour: 18,
    endHour: 21,
    timeRange: "18:00-21:00",
    color: "#f97316",
  },
  {
    key: MealPeriod.SUPPER,
    label: "Late supper",
    startHour: 21,
    endHour: 24,
    timeRange: "21:00-24:00",
    color: "#ec4899",
  },
] as const;

export const MEAL_SLOT_KEYS = MEAL_SLOTS.map((s) => s.key) as [
  MealSlotKey,
  ...MealSlotKey[],
];

export const LEGACY_MEAL_PERIOD_MAP: Record<string, MealSlotKey> = {
  MORNING: MealPeriod.BREAKFAST,
  MIDDAY: MealPeriod.LUNCH,
  AFTERNOON: MealPeriod.AFTERNOON_SNACK,
  EVENING: MealPeriod.DINNER,
  SNACK: MealPeriod.SUPPER,
};

export const DEFAULT_TIMEZONE = "Asia/Dhaka";

export function isValidTimeZone(timeZone: string): boolean {
  try {
    Intl.DateTimeFormat("en-CA", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export const COOKING_STYLE_MULTIPLIER: Record<CookingStyle, number> = {
  [CookingStyle.LIGHT_JHOL]: 0.88,
  [CookingStyle.STANDARD]: 1.0,
  [CookingStyle.RICH_BHUNA]: 1.22,
};

export const MEAL_PERIOD_LABELS: Record<MealPeriod, string> = Object.fromEntries(
  MEAL_SLOTS.map((s) => [s.key, s.label])
) as Record<MealPeriod, string>;

export const MEAL_PERIOD_ORDER: MealPeriod[] = MEAL_SLOTS.map((s) => s.key);

export function resolveMealSlot(
  eatenAt: Date = new Date(),
  timeZone: string = DEFAULT_TIMEZONE
): MealSlotKey {
  const tz = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIMEZONE;
  const hourStr = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    hour: "2-digit",
    hour12: false,
  }).format(eatenAt);
  const parsedHour = Number(hourStr);
  const hour = parsedHour === 24 ? 0 : parsedHour;
  const matched = MEAL_SLOTS.find(
    (s) => hour >= s.startHour && hour < s.endHour
  );
  return matched ? matched.key : MealPeriod.MIDNIGHT_SNACK;
}

export const CHART_PALETTE = [
  "#10b981",
  "#0ea5e9",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#f97316",
  "#6366f1",
  "#84cc16",
  "#ef4444",
] as const;

export function calculateAge(dateOfBirth: Date | null | undefined, now = new Date()): number | null {
  if (!dateOfBirth) return null;
  let age = now.getUTCFullYear() - dateOfBirth.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - dateOfBirth.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < dateOfBirth.getUTCDate())) {
    age -= 1;
  }
  return Math.max(0, age);
}

export function calculateBmi(
  weightKg: number | null | undefined,
  heightCm: number | null | undefined
): number | null {
  if (!weightKg || !heightCm || weightKg <= 0 || heightCm <= 0) return null;
  const heightM = heightCm / 100;
  return Number((weightKg / (heightM * heightM)).toFixed(1));
}

export function calculateBmr(options: {
  weightKg: number | null | undefined;
  heightCm: number | null | undefined;
  age: number | null | undefined;
  gender: Gender | null | undefined;
}): number | null {
  const { weightKg, heightCm, age, gender } = options;
  if (!weightKg || !heightCm || age == null || !gender || weightKg <= 0 || heightCm <= 0 || age < 0) {
    return null;
  }
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return Math.round(gender === Gender.MAN ? base + 5 : base - 161);
}

export function calculateMealCalories(
  grams: number,
  kcalPer100g: number,
  cookingStyle: CookingStyle
): number {
  const safeGrams = Math.max(0, Number(grams) || 0);
  const safeKcal = Math.max(0, Number(kcalPer100g) || 0);
  const multiplier = COOKING_STYLE_MULTIPLIER[cookingStyle] ?? 1.0;
  return Math.round((safeGrams / 100) * safeKcal * multiplier);
}

export interface WorkoutCaloriesOptions {
  sets: number;
  reps?: number | null;
  durationSeconds?: number | null;
  measureType?: WorkoutMeasureType | null;
  kcalPerSet: number;
  bodyWeightKg?: number | null;
  met?: number | null;
}

export function calculateWorkoutCalories(
  setsOrOptions: number | WorkoutCaloriesOptions,
  reps?: number,
  kcalPerSet?: number
): number {
  const opts: WorkoutCaloriesOptions =
    typeof setsOrOptions === "object"
      ? setsOrOptions
      : {
          sets: setsOrOptions,
          reps,
          measureType: WorkoutMeasureType.REPS,
          kcalPerSet: kcalPerSet ?? 0,
        };

  const safeSets = Math.max(0, Number(opts.sets) || 0);
  if (opts.measureType === WorkoutMeasureType.SECONDS) {
    const durationSec = Math.max(1, Number(opts.durationSeconds ?? opts.reps) || 30);
    const totalHours = (safeSets * durationSec) / 3600;
    const weightKg =
      opts.bodyWeightKg && opts.bodyWeightKg > 0 ? opts.bodyWeightKg : 70;
    const met =
      opts.met && opts.met > 0
        ? opts.met
        : Math.max(3.0, Math.min(10.0, (Number(opts.kcalPerSet) || 16) / 4));
    return Math.round(met * weightKg * totalHours);
  }

  const safeReps = Math.max(1, Number(opts.reps) || 12);
  const safeKcalPerSet = Math.max(0, Number(opts.kcalPerSet) || 0);
  const repVolumeMultiplier = Math.max(0.5, Math.min(2.5, safeReps / 12));
  return Math.round(safeSets * safeKcalPerSet * repVolumeMultiplier);
}

export function isValidCalendarDate(dateString: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month, day, 12, 0, 0));
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month &&
    parsed.getUTCDate() === day
  );
}

export function isValidBirthDate(dateString: string, now = new Date()): boolean {
  if (!isValidCalendarDate(dateString)) return false;
  const parsed = parseCalendarDate(dateString);
  const minDate = new Date(Date.UTC(1900, 0, 1, 0, 0, 0));
  const todayUtcEnd = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59)
  );
  return parsed >= minDate && parsed <= todayUtcEnd;
}

/**
 * Parses a calendar date string ("YYYY-MM-DD") into UTC noon to prevent timezone drift.
 */
export function parseCalendarDate(dateString: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString.trim());
  if (!match) {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 12, 0, 0));
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return new Date(Date.UTC(year, month, day, 12, 0, 0));
}

export function toDateKey(input: Date | string): string {
  if (typeof input === "string") {
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(input.trim());
    if (match?.[1]) return match[1];
  }
  const d = typeof input === "string" ? new Date(input) : input;
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getTodayDateKey(
  timeZone: string = DEFAULT_TIMEZONE,
  now: Date = new Date()
): string {
  const tz = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIMEZONE;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function dayRangeFromKey(dateKey: string): { start: Date; end: Date } {
  const parsed = parseCalendarDate(dateKey);
  const start = new Date(
    Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate(), 0, 0, 0, 0)
  );
  const end = new Date(
    Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate(), 23, 59, 59, 999)
  );
  return { start, end };
}

export function inferFoodCategory(foodName: string): string {
  const lower = foodName.toLowerCase();
  if (
    lower.includes("rice") ||
    lower.includes("bhat") ||
    lower.includes("ruti") ||
    lower.includes("roti") ||
    lower.includes("paratha") ||
    lower.includes("bread") ||
    lower.includes("oats") ||
    lower.includes("khichuri") ||
    lower.includes("ভাত") ||
    lower.includes("রুটি") ||
    lower.includes("পরোটা") ||
    lower.includes("খিচুড়ি")
  ) {
    return "Grains & Rice";
  }
  if (
    lower.includes("fish") ||
    lower.includes("mach") ||
    lower.includes("ilish") ||
    lower.includes("rui") ||
    lower.includes("chicken") ||
    lower.includes("murg") ||
    lower.includes("beef") ||
    lower.includes("mutton") ||
    lower.includes("egg") ||
    lower.includes("dim") ||
    lower.includes("মাছ") ||
    lower.includes("ইলিশ") ||
    lower.includes("রুই") ||
    lower.includes("মুরগি") ||
    lower.includes("মাংস") ||
    lower.includes("ডিম")
  ) {
    return "Fish & Protein";
  }
  if (
    lower.includes("dal") ||
    lower.includes("lentil") ||
    lower.includes("chola") ||
    lower.includes("boot") ||
    lower.includes("ডাল") ||
    lower.includes("ছোলা")
  ) {
    return "Dal & Legumes";
  }
  if (
    lower.includes("torkari") ||
    lower.includes("bhaji") ||
    lower.includes("bhorta") ||
    lower.includes("shak") ||
    lower.includes("veg") ||
    lower.includes("kola") ||
    lower.includes("begun") ||
    lower.includes("aloo") ||
    lower.includes("তরকারি") ||
    lower.includes("ভাজি") ||
    lower.includes("ভর্তা") ||
    lower.includes("শাক") ||
    lower.includes("আলু") ||
    lower.includes("বেগুন") ||
    lower.includes("সবজি")
  ) {
    return "Vegetables & Torkari";
  }
  if (
    lower.includes("tea") ||
    lower.includes("cha") ||
    lower.includes("coffee") ||
    lower.includes("juice") ||
    lower.includes("milk") ||
    lower.includes("lassi") ||
    lower.includes("চা") ||
    lower.includes("কফি") ||
    lower.includes("দুধ") ||
    lower.includes("লাচ্ছি")
  ) {
    return "Beverages & Drinks";
  }
  if (
    lower.includes("guava") ||
    lower.includes("peyara") ||
    lower.includes("fruit") ||
    lower.includes("banana") ||
    lower.includes("mango") ||
    lower.includes("muri") ||
    lower.includes("chanachur") ||
    lower.includes("snack") ||
    lower.includes("পেয়ারা") ||
    lower.includes("মুড়ি") ||
    lower.includes("চানাচুর") ||
    lower.includes("ফল")
  ) {
    return "Fruits & Snacks";
  }
  return "Home-Cooked Meals";
}


export const FITNESS_GOAL_VALUES = Object.values(FitnessGoal) as [
  FitnessGoal,
  ...FitnessGoal[],
];

export const ACTIVITY_LEVEL_VALUES = Object.values(ActivityLevel) as [
  ActivityLevel,
  ...ActivityLevel[],
];

export const DIETARY_PREFERENCE_VALUES = Object.values(DietaryPreference) as [
  DietaryPreference,
  ...DietaryPreference[],
];

export const ACTIVITY_MULTIPLIER: Record<ActivityLevel, number> = {
  [ActivityLevel.SEDENTARY]: 1.2,
  [ActivityLevel.LIGHT]: 1.375,
  [ActivityLevel.MODERATE]: 1.55,
  [ActivityLevel.ACTIVE]: 1.725,
  [ActivityLevel.VERY_ACTIVE]: 1.9,
};

export const GOAL_CALORIE_DELTA: Record<FitnessGoal, number> = {
  [FitnessGoal.LOSE_WEIGHT]: -450,
  [FitnessGoal.GAIN_WEIGHT]: 400,
  [FitnessGoal.GAIN_MUSCLE]: 250,
  [FitnessGoal.BODY_RECOMPOSITION]: -150,
  [FitnessGoal.MAINTAIN_WEIGHT]: 0,
  [FitnessGoal.IMPROVE_FITNESS]: 0,
};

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
    slot: MealPeriod;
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

export function calculatePersonalizedRecommendations(input: {
  weightKg: number | null | undefined;
  heightCm: number | null | undefined;
  age: number | null | undefined;
  gender: Gender | null | undefined;
  fitnessGoal?: FitnessGoal | null;
  activityLevel?: ActivityLevel | null;
  dietaryPreference?: DietaryPreference | null;
  targetWeightKg?: number | null;
  dailyCalorieGoalOverride?: number | null;
}): PersonalizedRecommendations {
  const goal: FitnessGoal = input.fitnessGoal ?? FitnessGoal.MAINTAIN_WEIGHT;
  const activity: ActivityLevel = input.activityLevel ?? ActivityLevel.MODERATE;
  const dietary: DietaryPreference = input.dietaryPreference ?? DietaryPreference.BALANCED;

  const bmr = calculateBmr({
    weightKg: input.weightKg,
    heightCm: input.heightCm,
    age: input.age,
    gender: input.gender,
  });

  const tdee =
    bmr !== null ? Math.round(bmr * ACTIVITY_MULTIPLIER[activity]) : null;

  const computedCalories =
    tdee !== null
      ? Math.max(800, Math.min(8000, tdee + GOAL_CALORIE_DELTA[goal]))
      : (input.dailyCalorieGoalOverride ?? 2000);

  const recommendedCalories =
    input.dailyCalorieGoalOverride && input.dailyCalorieGoalOverride >= 800
      ? input.dailyCalorieGoalOverride
      : computedCalories;

  let proteinPct = 0.25;
  let carbsPct = 0.45;
  let fatPct = 0.3;

  if (goal === FitnessGoal.GAIN_MUSCLE || goal === FitnessGoal.BODY_RECOMPOSITION) {
    proteinPct = 0.32;
    carbsPct = 0.43;
    fatPct = 0.25;
  } else if (goal === FitnessGoal.LOSE_WEIGHT) {
    proteinPct = 0.3;
    carbsPct = 0.4;
    fatPct = 0.3;
  } else if (goal === FitnessGoal.GAIN_WEIGHT) {
    proteinPct = 0.24;
    carbsPct = 0.5;
    fatPct = 0.26;
  }

  if (dietary === DietaryPreference.HIGH_PROTEIN) {
    proteinPct = Math.max(proteinPct, 0.35);
    carbsPct = Math.max(0.3, 1 - proteinPct - fatPct);
  } else if (dietary === DietaryPreference.LOW_CARB) {
    carbsPct = 0.25;
    proteinPct = 0.32;
    fatPct = 0.43;
  } else if (dietary === DietaryPreference.VEGETARIAN) {
    proteinPct = Math.max(0.22, proteinPct - 0.03);
    carbsPct = 1 - proteinPct - fatPct;
  }

  const proteinGrams = Math.round((recommendedCalories * proteinPct) / 4);
  const carbsGrams = Math.round((recommendedCalories * carbsPct) / 4);
  const fatGrams = Math.round((recommendedCalories * fatPct) / 9);

  const safeWeight = input.weightKg && input.weightKg > 0 ? input.weightKg : 65;
  const activityWaterBonus =
    activity === ActivityLevel.ACTIVE || activity === ActivityLevel.VERY_ACTIVE
      ? 500
      : activity === ActivityLevel.MODERATE
        ? 250
        : 0;
  const dailyWaterGoalMl = Math.round(safeWeight * 35 + activityWaterBonus);

  const remainingWeightKg =
    input.weightKg && input.targetWeightKg
      ? Number(Math.abs(input.weightKg - input.targetWeightKg).toFixed(1))
      : null;

  const weightDirection: "lose" | "gain" | "maintain" =
    input.weightKg && input.targetWeightKg
      ? input.weightKg > input.targetWeightKg + 0.2
        ? "lose"
        : input.weightKg < input.targetWeightKg - 0.2
          ? "gain"
          : "maintain"
      : goal === FitnessGoal.LOSE_WEIGHT
        ? "lose"
        : goal === FitnessGoal.GAIN_WEIGHT || goal === FitnessGoal.GAIN_MUSCLE
          ? "gain"
          : "maintain";

  const mealDistribution: Array<{ slot: MealPeriod; label: string; share: number }> = [
    { slot: MealPeriod.BREAKFAST, label: "Breakfast", share: 0.25 },
    { slot: MealPeriod.LUNCH, label: "Lunch", share: 0.35 },
    { slot: MealPeriod.AFTERNOON_SNACK, label: "Afternoon snack", share: 0.12 },
    { slot: MealPeriod.DINNER, label: "Dinner", share: 0.28 },
  ];

  const suggestedMealPlan = mealDistribution.map((item) => {
    const targetKcal = Math.round(recommendedCalories * item.share);
    const portionGrams = Math.round((targetKcal / 160) * 100);
    return {
      slot: item.slot,
      label: item.label,
      targetKcal,
      portionGrams,
    };
  });

  const foodAlternatives =
    dietary === DietaryPreference.VEGETARIAN
      ? [
          { category: "Protein", primary: "Masoor Dal (Lentils)", alternative: "Paneer / Chickpeas" },
          { category: "Grains", primary: "White Rice", alternative: "Brown Rice / Lal Ruti" },
          { category: "Snacks", primary: "Fried Snacks", alternative: "Roasted Chana & Fruit" },
        ]
      : [
          { category: "Protein", primary: "Beef Bhuna", alternative: "Grilled Chicken / Rui Fish" },
          { category: "Grains", primary: "White Rice", alternative: "Lal Ruti (Whole Wheat)" },
          { category: "Cooking Style", primary: "Rich Bhuna", alternative: "Light Jhol (-28% oil)" },
        ];

  const guidanceKeys = [
    `guidance.goal.${goal}`,
    `guidance.activity.${activity}`,
    `guidance.dietary.${dietary}`,
  ];

  return {
    recommendedCalories: computedCalories,
    bmr,
    tdee,
    proteinGrams,
    carbsGrams,
    fatGrams,
    dailyWaterGoalMl,
    remainingWeightKg,
    weightDirection,
    suggestedMealPlan,
    foodAlternatives,
    guidanceKeys,
  };
}
