export { cn } from "cn";
import {
  CookingStyle,
  Gender,
  MealPeriod,
  WorkoutAnimationKey,
  WorkoutMeasureType,
  WorkoutSplit,
  type MealSlotKey,
} from "@/types/enum";
import type { MealSlotDefinition } from "@/types/meal";

export const COOKING_STYLE_META: Record<
  CookingStyle,
  {
    label: string;
    shortLabel: string;
    multiplier: number;
    description: string;
    badgeClass: string;
  }
> = {
  [CookingStyle.LIGHT_JHOL]: {
    label: "Light Jhol",
    shortLabel: "Light Jhol (-12%)",
    multiplier: 0.88,
    description: "Watery curry with minimal oil",
    badgeClass:
      "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  },
  [CookingStyle.STANDARD]: {
    label: "Standard Home-Cooked",
    shortLabel: "Standard (1.0x)",
    multiplier: 1.0,
    description: "Balanced everyday home cooking",
    badgeClass:
      "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
  },
  [CookingStyle.RICH_BHUNA]: {
    label: "Rich Bhuna / Fatty Fish",
    shortLabel: "Rich Bhuna (+22%)",
    multiplier: 1.22,
    description: "Oil-rich bhuna or fatty fish cuts",
    badgeClass:
      "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  },
};

export function getCurrentSlotKey(
  slots: readonly MealSlotDefinition[],
  timeZone?: string | null,
  now: Date = new Date()
): MealSlotKey {
  if (slots.length === 0) return MealPeriod.LUNCH;
  const tz =
    timeZone ||
    (typeof Intl !== "undefined"
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : undefined) ||
    "Asia/Dhaka";
  let hour = 12;
  try {
    const hourStr = new Intl.DateTimeFormat("en-GB", {
      timeZone: tz,
      hour: "2-digit",
      hour12: false,
    }).format(now);
    const parsed = Number(hourStr);
    hour = parsed === 24 ? 0 : parsed;
  } catch {
    hour = now.getHours();
  }
  const match = slots.find((s) => hour >= s.startHour && hour < s.endHour);
  return match ? match.key : slots[0]!.key;
}

export function calculateMealCalories(
  grams: number,
  kcalPer100g: number,
  cookingStyle: CookingStyle
): number {
  const safeGrams = Math.max(0, Number(grams) || 0);
  const safeKcal = Math.max(0, Number(kcalPer100g) || 0);
  const multiplier = COOKING_STYLE_META[cookingStyle]?.multiplier ?? 1.0;
  return Math.round((safeGrams / 100) * safeKcal * multiplier);
}

export function formatKcal(value: number): string {
  return Math.round(value).toLocaleString("en-US");
}

/**
 * Parses a calendar date string ("YYYY-MM-DD") into a UTC noon Date
 * to prevent local timezone offsets from drifting the calendar date.
 */
export function parseCalendarDate(dateString: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString.trim());
  if (!match) {
    const now = new Date();
    return new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 12, 0, 0)
    );
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return new Date(Date.UTC(year, month, day, 12, 0, 0));
}

export function toDateKey(input: Date | string): string {
  if (typeof input === "string") {
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(input.trim());
    if (match) return match[1];
  }
  const d = typeof input === "string" ? new Date(input) : input;
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getTodayDateKey(timeZone?: string | null): string {
  const tz =
    timeZone ||
    (typeof Intl !== "undefined"
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : undefined) ||
    "Asia/Dhaka";
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Dhaka",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  }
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

export function calculateAgeFromDateString(
  dateOfBirth: string | null | undefined,
): number | null {
  if (!dateOfBirth || !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
    return null;
  }

  const [yearStr, monthStr, dayStr] = dateOfBirth.split("-");
  const birthYear = Number(yearStr);
  const birthMonth = Number(monthStr) - 1;
  const birthDay = Number(dayStr);

  const dob = new Date(Date.UTC(birthYear, birthMonth, birthDay));
  if (
    Number.isNaN(dob.getTime()) ||
    dob.getUTCFullYear() !== birthYear ||
    dob.getUTCMonth() !== birthMonth ||
    dob.getUTCDate() !== birthDay
  ) {
    return null;
  }

  const now = new Date();
  let age = now.getUTCFullYear() - birthYear;
  const monthDiff = now.getUTCMonth() - birthMonth;
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && now.getUTCDate() < birthDay)
  ) {
    age -= 1;
  }

  return age >= 0 ? age : null;
}

export function calculateBmi(
  weightKg: number | null | undefined,
  heightCm: number | null | undefined,
): number | null {
  if (!weightKg || !heightCm || weightKg <= 0 || heightCm <= 0) {
    return null;
  }
  const heightM = heightCm / 100;
  return Number((weightKg / (heightM * heightM)).toFixed(1));
}

export function getBmiInsight(bmi: number | null): {
  category: string;
  badgeClass: string;
  message: string;
} {
  if (bmi === null) {
    return {
      category: "Ready to calculate",
      badgeClass: "bg-muted text-muted-foreground border-border",
      message: "Complete your height and weight to view your personalized insight.",
    };
  }
  if (bmi < 18.5) {
    return {
      category: "Underweight",
      badgeClass: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
      message:
        "Fuel consistently with nourishing home-cooked proteins, rice, and healthy fats to build strength steadily.",
    };
  }
  if (bmi < 25) {
    return {
      category: "Healthy Balance",
      badgeClass:
        "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
      message:
        "You are right in the balanced zone! Mindful daily portions and balanced home meals will keep your energy thriving.",
    };
  }
  if (bmi < 30) {
    return {
      category: "Overweight",
      badgeClass:
        "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
      message:
        "Small daily swaps—like choosing Light Jhol over heavy bhuna oils—make sustainable fat loss feel effortless.",
    };
  }
  return {
    category: "High BMI",
    badgeClass:
      "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
    message:
      "Every single meal choice counts! Consistent awareness and realistic calorie steps build lasting momentum.",
  };
}

export function calculateBmr(options: {
  weightKg: number | null | undefined;
  heightCm: number | null | undefined;
  age: number | null | undefined;
  gender: Gender | null | undefined;
}): number | null {
  const { weightKg, heightCm, age, gender } = options;
  if (
    !weightKg ||
    !heightCm ||
    age === null ||
    age === undefined ||
    !gender ||
    weightKg <= 0 ||
    heightCm <= 0 ||
    age < 0
  ) {
    return null;
  }
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return Math.round(gender === Gender.MAN ? base + 5 : base - 161);
}

export const WORKOUT_SPLIT_META: Record<
  WorkoutSplit,
  {
    label: string;
    shortLabel: string;
    description: string;
    badgeClass: string;
  }
> = {
  CHEST_DAY: {
    label: "Chest Day",
    shortLabel: "Chest",
    description: "Pecs, upper chest & front delts",
    badgeClass: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  },
  BACK_DAY: {
    label: "Back Day",
    shortLabel: "Back",
    description: "Lats, rhomboids & posture",
    badgeClass: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
  },
  LEG_DAY: {
    label: "Leg Day",
    shortLabel: "Legs",
    description: "Quads, glutes, hamstrings & calves",
    badgeClass:
      "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  },
  SHOULDER_DAY: {
    label: "Shoulder Day",
    shortLabel: "Shoulders",
    description: "Deltoids & overhead stability",
    badgeClass:
      "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  },
  ARM_DAY: {
    label: "Arm Day",
    shortLabel: "Arms",
    description: "Biceps, triceps & forearms",
    badgeClass:
      "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30",
  },
  CORE_ABS: {
    label: "Core & Abs",
    shortLabel: "Core",
    description: "Deep core stability & planks",
    badgeClass: "bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30",
  },
  FULL_BODY: {
    label: "Full Body",
    shortLabel: "Full Body",
    description: "Total-body strength & endurance",
    badgeClass:
      "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
  },
  CARDIO_HIIT: {
    label: "Cardio / HIIT",
    shortLabel: "Cardio",
    description: "High-heart-rate fat burn intervals",
    badgeClass:
      "bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30",
  },
  PUSH: {
    label: "Push Day",
    shortLabel: "Push",
    description: "Chest, shoulders & triceps",
    badgeClass: "bg-pink-500/15 text-pink-700 dark:text-pink-300 border-pink-500/30",
  },
  PULL: {
    label: "Pull Day",
    shortLabel: "Pull",
    description: "Back, rear delts & biceps",
    badgeClass: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30",
  },
  CUSTOM: {
    label: "Custom Split",
    shortLabel: "Custom",
    description: "Personalized split routine",
    badgeClass:
      "bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/30",
  },
};

export const WORKOUT_SPLIT_ORDER: WorkoutSplit[] = Object.values(WorkoutSplit);

export const WORKOUT_ANIMATION_OPTIONS: Array<{
  key: WorkoutAnimationKey;
  label: string;
}> = [
  { key: WorkoutAnimationKey.PUSHUP, label: "Push-Up Motion" },
  { key: WorkoutAnimationKey.PRESS, label: "Incline / Overhead Press" },
  { key: WorkoutAnimationKey.SQUAT, label: "Squat Drive" },
  { key: WorkoutAnimationKey.LUNGE, label: "Alternating Lunge" },
  { key: WorkoutAnimationKey.PULL, label: "Row / Pull Motion" },
  { key: WorkoutAnimationKey.CURL, label: "Arm Curl" },
  { key: WorkoutAnimationKey.PLANK, label: "Core Plank Hold" },
  { key: WorkoutAnimationKey.CARDIO, label: "Jumping Jack / HIIT" },
  { key: WorkoutAnimationKey.FULL_BODY, label: "Full-Body Burpee Flow" },
];

export function calculateWorkoutCalories(
  sets: number,
  reps: number,
  kcalPerSet: number,
  options?: {
    measureType?: WorkoutMeasureType;
    durationSeconds?: number | null;
    bodyWeightKg?: number | null;
    met?: number | null;
  }
): number {
  const safeSets = Math.max(0, Number(sets) || 0);
  if (options?.measureType === WorkoutMeasureType.SECONDS) {
    const durationSec = Math.max(1, Number(options.durationSeconds ?? reps) || 30);
    const totalHours = (safeSets * durationSec) / 3600;
    const weightKg =
      options.bodyWeightKg && options.bodyWeightKg > 0 ? options.bodyWeightKg : 70;
    const met =
      options.met && options.met > 0
        ? options.met
        : Math.max(3.0, Math.min(10.0, (Number(kcalPerSet) || 16) / 4));
    return Math.round(met * weightKg * totalHours);
  }
  const safeReps = Math.max(1, Number(reps) || 12);
  const safeKcalPerSet = Math.max(0, Number(kcalPerSet) || 0);
  const repVolumeMultiplier = Math.max(0.5, Math.min(2.5, safeReps / 12));
  return Math.round(safeSets * safeKcalPerSet * repVolumeMultiplier);
}
