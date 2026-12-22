export { cn } from "cn";
import type { CookingStyle, MealPeriod } from "@/types/enum";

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
