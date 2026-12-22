import { describe, expect, it } from "vitest";
import {
  calculateAge,
  calculateBmi,
  calculateBmr,
  calculateMealCalories,
  calculateWorkoutCalories,
  dayRangeFromKey,
  inferFoodCategory,
  parseCalendarDate,
  toDateKey,
} from "../src/app/lib/nutrition";

describe("nutrition utilities", () => {
  it("calculates meal calories with cooking style multipliers", () => {
    expect(calculateMealCalories(200, 150, "STANDARD")).toBe(300);
    expect(calculateMealCalories(200, 150, "LIGHT_JHOL")).toBe(264);
    expect(calculateMealCalories(200, 150, "RICH_BHUNA")).toBe(366);
    expect(calculateMealCalories(-50, 100, "STANDARD")).toBe(0);
  });

  it("calculates age, BMI, and Mifflin-St Jeor BMR accurately", () => {
    const refNow = new Date("2026-12-22T12:00:00.000Z");
    expect(calculateAge(new Date("1998-05-15T12:00:00.000Z"), refNow)).toBe(28);
    expect(calculateAge(new Date("1998-12-25T12:00:00.000Z"), refNow)).toBe(27);
    expect(calculateAge(null, refNow)).toBeNull();
    expect(calculateBmi(68, 172)).toBe(23);
    expect(calculateBmr({ weightKg: 68, heightCm: 172, age: 28, gender: "MAN" })).toBe(1620);
    expect(calculateBmr({ weightKg: 58, heightCm: 162, age: 26, gender: "WOMAN" })).toBe(1302);
  });

  it("parses calendar dates to UTC noon and formats keys reliably", () => {
    const d = parseCalendarDate("2026-12-22");
    expect(d.toISOString()).toBe("2026-12-22T12:00:00.000Z");
    expect(toDateKey(d)).toBe("2026-12-22");

    const range = dayRangeFromKey("2026-12-22");
    expect(range.start.toISOString()).toBe("2026-12-22T00:00:00.000Z");
    expect(range.end.toISOString()).toBe("2026-12-22T23:59:59.999Z");
  });

  it("calculates workout calorie burn proportionally to sets, reps, and burn rate", () => {
    expect(calculateWorkoutCalories(4, 12, 20)).toBe(80);
    expect(calculateWorkoutCalories(4, 24, 20)).toBe(160);
    expect(calculateWorkoutCalories(3, 6, 20)).toBe(30); // clamped 0.5x rep multiplier
    expect(calculateWorkoutCalories(2, 60, 20)).toBe(100); // clamped 2.5x rep multiplier
    expect(calculateWorkoutCalories(0, 12, 20)).toBe(0);
  });

  it("infers Bangladeshi and home-cooked food categories", () => {
    expect(inferFoodCategory("Cooked White Rice")).toBe("Grains & Rice");
    expect(inferFoodCategory("Ilish Bhuna")).toBe("Fish & Protein");
    expect(inferFoodCategory("Masoor Dal")).toBe("Dal & Legumes");
    expect(inferFoodCategory("Aloo Bhorta")).toBe("Vegetables & Torkari");
    expect(inferFoodCategory("Dudh Cha")).toBe("Beverages & Drinks");
    expect(inferFoodCategory("Guava (Peyara)")).toBe("Fruits & Snacks");
    expect(inferFoodCategory("Special Khashir Korma")).toBe("Home-Cooked Meals");
  });
});
