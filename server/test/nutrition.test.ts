import { describe, expect, it } from "vitest";
import {
  ActivityLevel,
  CookingStyle,
  DietaryPreference,
  FitnessGoal,
  Gender,
  MealPeriod,
  calculateAge,
  calculateBmi,
  calculateBmr,
  calculateMealCalories,
  calculatePersonalizedRecommendations,
  calculateWorkoutCalories,
  dayRangeFromKey,
  getTodayDateKey,
  inferFoodCategory,
  parseCalendarDate,
  resolveMealSlot,
  toDateKey,
} from "../src/app/lib/nutrition";
import { updateMealBodySchema } from "../src/app/modules/meals/meals.validation";
import { mapLegacyMealPeriod } from "../src/app/seed/migrate-slots";

describe("nutrition utilities", () => {
  it("calculates meal calories with cooking style multipliers", () => {
    expect(calculateMealCalories(200, 150, CookingStyle.STANDARD)).toBe(300);
    expect(calculateMealCalories(200, 150, CookingStyle.LIGHT_JHOL)).toBe(264);
    expect(calculateMealCalories(200, 150, CookingStyle.RICH_BHUNA)).toBe(366);
    expect(calculateMealCalories(-50, 100, CookingStyle.STANDARD)).toBe(0);
  });

  it("calculates age, BMI, and Mifflin-St Jeor BMR accurately", () => {
    const refNow = new Date("2026-12-22T12:00:00.000Z");
    expect(calculateAge(new Date("1998-05-15T12:00:00.000Z"), refNow)).toBe(28);
    expect(calculateAge(new Date("1998-12-25T12:00:00.000Z"), refNow)).toBe(27);
    expect(calculateAge(null, refNow)).toBeNull();
    expect(calculateBmi(68, 172)).toBe(23);
    expect(calculateBmr({ weightKg: 68, heightCm: 172, age: 28, gender: Gender.MAN })).toBe(1620);
    expect(calculateBmr({ weightKg: 58, heightCm: 162, age: 26, gender: Gender.WOMAN })).toBe(1302);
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

    // Bengali-only food names
    expect(inferFoodCategory("সাদা ভাত")).toBe("Grains & Rice");
    expect(inferFoodCategory("রুই মাছের ঝোল")).toBe("Fish & Protein");
    expect(inferFoodCategory("মসুর ডাল")).toBe("Dal & Legumes");
    expect(inferFoodCategory("আলু ভর্তা")).toBe("Vegetables & Torkari");
    expect(inferFoodCategory("দুধ চা")).toBe("Beverages & Drinks");
    expect(inferFoodCategory("পেয়ারা")).toBe("Fruits & Snacks");
  });

  it("resolves today's date key in the user's IANA timezone and omits defaults in updateMealBodySchema", () => {
    // 2026-12-23T21:00:00Z is 2026-12-24 03:00 in Asia/Dhaka (UTC+6)
    const utcLateNight = new Date("2026-12-23T21:00:00.000Z");
    expect(getTodayDateKey("UTC", utcLateNight)).toBe("2026-12-23");
    expect(getTodayDateKey("Asia/Dhaka", utcLateNight)).toBe("2026-12-24");

    // B7: PATCH without cookingStyle must NOT inject "STANDARD"
    const parsedPatch = updateMealBodySchema.parse({ grams: 250 });
    expect(parsedPatch).toEqual({ grams: 250 });
    expect("cookingStyle" in parsedPatch).toBe(false);
  });

  it("maps 8 meal slots at exact boundary times in Asia/Dhaka and maps legacy 5 periods", () => {
    // 02:59 Asia/Dhaka (UTC+6) = 20:59Z previous day
    expect(
      resolveMealSlot(new Date("2026-12-22T20:59:00.000Z"), "Asia/Dhaka")
    ).toBe(MealPeriod.MIDNIGHT_SNACK);
    // 03:00 Asia/Dhaka (UTC+6) = 21:00Z previous day
    expect(
      resolveMealSlot(new Date("2026-12-22T21:00:00.000Z"), "Asia/Dhaka")
    ).toBe(MealPeriod.PRE_DAWN);
    // 23:59 Asia/Dhaka (UTC+6) = 17:59Z same day
    expect(
      resolveMealSlot(new Date("2026-12-23T17:59:00.000Z"), "Asia/Dhaka")
    ).toBe(MealPeriod.SUPPER);
    // 00:00 Asia/Dhaka (UTC+6) = 18:00Z previous day
    expect(
      resolveMealSlot(new Date("2026-12-23T18:00:00.000Z"), "Asia/Dhaka")
    ).toBe(MealPeriod.MIDNIGHT_SNACK);

    expect(mapLegacyMealPeriod("MORNING")).toBe(MealPeriod.BREAKFAST);
    expect(mapLegacyMealPeriod("MIDDAY")).toBe(MealPeriod.LUNCH);
    expect(mapLegacyMealPeriod("AFTERNOON")).toBe(MealPeriod.AFTERNOON_SNACK);
    expect(mapLegacyMealPeriod("EVENING")).toBe(MealPeriod.DINNER);
    expect(mapLegacyMealPeriod("SNACK")).toBe(MealPeriod.SUPPER);
  });

  it("computes personalized calorie, macro, water, and meal plan recommendations by goal", () => {
    const lose = calculatePersonalizedRecommendations({
      weightKg: 80,
      heightCm: 175,
      age: 30,
      gender: Gender.MAN,
      fitnessGoal: FitnessGoal.LOSE_WEIGHT,
      activityLevel: ActivityLevel.MODERATE,
      dietaryPreference: DietaryPreference.HIGH_PROTEIN,
      targetWeightKg: 72,
    });
    expect(lose.bmr).toBe(1749);
    expect(lose.tdee).toBe(2711);
    expect(lose.recommendedCalories).toBe(2261);
    expect(lose.proteinGrams).toBeGreaterThan(180);
    expect(lose.dailyWaterGoalMl).toBe(3050);
    expect(lose.remainingWeightKg).toBe(8);
    expect(lose.weightDirection).toBe("lose");
    expect(lose.suggestedMealPlan).toHaveLength(4);
    expect(lose.foodAlternatives).toHaveLength(3);

    const gain = calculatePersonalizedRecommendations({
      weightKg: 58,
      heightCm: 168,
      age: 24,
      gender: Gender.WOMAN,
      fitnessGoal: FitnessGoal.GAIN_MUSCLE,
      activityLevel: ActivityLevel.ACTIVE,
      dietaryPreference: DietaryPreference.VEGETARIAN,
      targetWeightKg: 63,
    });
    expect(gain.recommendedCalories).toBeGreaterThan(gain.tdee!);
    expect(gain.weightDirection).toBe("gain");
    expect(gain.remainingWeightKg).toBe(5);
  });
});
