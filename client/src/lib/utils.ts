export { cn } from "cn";
import type { CookingStyle, Gender, MealPeriod } from "@/types/enum";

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
  LIGHT_JHOL: {
    label: "Light Jhol",
    shortLabel: "Light Jhol (-12%)",
    multiplier: 0.88,
    description: "Watery curry with minimal oil",
    badgeClass:
      "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  },
  STANDARD: {
    label: "Standard Home-Cooked",
    shortLabel: "Standard (1.0x)",
    multiplier: 1.0,
    description: "Balanced everyday home cooking",
    badgeClass:
      "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
  },
  RICH_BHUNA: {
    label: "Rich Bhuna / Fatty Fish",
    shortLabel: "Rich Bhuna (+22%)",
    multiplier: 1.22,
    description: "Oil-rich bhuna or fatty fish cuts",
    badgeClass:
      "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  },
};

export const MEAL_PERIOD_META: Record<
  MealPeriod,
  { label: string; timeHint: string; order: number }
> = {
  MORNING: { label: "Morning", timeHint: "Breakfast / Cha", order: 1 },
  MIDDAY: { label: "Midday", timeHint: "Lunch / Bhat & Curry", order: 2 },
  AFTERNOON: { label: "Afternoon", timeHint: "Bikel / Fruits", order: 3 },
  EVENING: { label: "Evening", timeHint: "Dinner / Ruti & Dal", order: 4 },
  SNACK: { label: "Snack", timeHint: "Late / Extra", order: 5 },
};

export const MEAL_PERIOD_ORDER: MealPeriod[] = [
  "MORNING",
  "MIDDAY",
  "AFTERNOON",
  "EVENING",
  "SNACK",
];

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

export function getTodayDateKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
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
  return Math.round(gender === "MAN" ? base + 5 : base - 161);
}
