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
    key: "MIDNIGHT_SNACK",
    label: "Midnight snack",
    startHour: 0,
    endHour: 3,
    timeRange: "00:00-03:00",
    color: "#6366f1",
  },
  {
    key: "PRE_DAWN",
    label: "Pre-dawn / Sehri",
    startHour: 3,
    endHour: 6,
    timeRange: "03:00-06:00",
    color: "#8b5cf6",
  },
  {
    key: "BREAKFAST",
    label: "Breakfast",
    startHour: 6,
    endHour: 9,
    timeRange: "06:00-09:00",
    color: "#f59e0b",
  },
  {
    key: "MORNING_SNACK",
    label: "Mid-morning snack",
    startHour: 9,
    endHour: 12,
    timeRange: "09:00-12:00",
    color: "#14b8a6",
  },
  {
    key: "LUNCH",
    label: "Lunch",
    startHour: 12,
    endHour: 15,
    timeRange: "12:00-15:00",
    color: "#0ea5e9",
  },
  {
    key: "AFTERNOON_SNACK",
    label: "Afternoon snack",
    startHour: 15,
    endHour: 18,
    timeRange: "15:00-18:00",
    color: "#10b981",
  },
  {
    key: "DINNER",
    label: "Dinner",
    startHour: 18,
    endHour: 21,
    timeRange: "18:00-21:00",
    color: "#f97316",
  },
  {
    key: "SUPPER",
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
  MORNING: "BREAKFAST",
  MIDDAY: "LUNCH",
  AFTERNOON: "AFTERNOON_SNACK",
  EVENING: "DINNER",
  SNACK: "SUPPER",
};

export type CookingStyle = "LIGHT_JHOL" | "STANDARD" | "RICH_BHUNA";

export type WorkoutMeasureType = "REPS" | "SECONDS";

export const DEFAULT_TIMEZONE = "Asia/Dhaka";

export function isValidTimeZone(timeZone: string): boolean {
  try {
    Intl.DateTimeFormat("en-CA", { timeZone });
    return true;
  } catch {
    return false;
  }
}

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

export const COOKING_STYLE_MULTIPLIER: Record<CookingStyle, number> = {
  LIGHT_JHOL: 0.88,
  STANDARD: 1.0,
  RICH_BHUNA: 1.22,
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
  return matched ? matched.key : "MIDNIGHT_SNACK";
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
  return Math.round(gender === "MAN" ? base + 5 : base - 161);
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
          measureType: "REPS",
          kcalPerSet: kcalPerSet ?? 0,
        };

  const safeSets = Math.max(0, Number(opts.sets) || 0);
  if (opts.measureType === "SECONDS") {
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
    lower.includes("khichuri")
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
    lower.includes("dim")
  ) {
    return "Fish & Protein";
  }
  if (
    lower.includes("dal") ||
    lower.includes("lentil") ||
    lower.includes("chola") ||
    lower.includes("boot")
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
    lower.includes("aloo")
  ) {
    return "Vegetables & Torkari";
  }
  if (
    lower.includes("tea") ||
    lower.includes("cha") ||
    lower.includes("coffee") ||
    lower.includes("juice") ||
    lower.includes("milk") ||
    lower.includes("lassi")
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
    lower.includes("snack")
  ) {
    return "Fruits & Snacks";
  }
  return "Home-Cooked Meals";
}
