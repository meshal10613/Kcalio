import { describe, expect, it } from "vitest";
import { ActivityLevel, Gender, Role } from "../src/app/lib/nutrition";
import type { PrismaClient } from "../src/generated/prisma/client";
import { getTodayDateKey, parseCalendarDate, toDateKey } from "../src/app/lib/nutrition";
import {
  awardEligibleBadges,
  computeStreaksAndBadges,
} from "../src/app/modules/streaks/streaks.service";

function shiftKey(dateKey: string, deltaDays: number): string {
  const dt = parseCalendarDate(dateKey);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return toDateKey(dt);
}

function createStreaksMockPrisma(opts: {
  meals: Array<{ date: string; totalKcal: number }>;
  workouts: Array<{ date: string; completed: boolean }>;
  restDaysOfWeek?: number[];
}) {
  const restSet = new Set(opts.restDaysOfWeek ?? []);
  return {
    mealLog: {
      findMany: async () =>
        opts.meals.map((m) => ({
          date: parseCalendarDate(m.date),
          totalKcal: m.totalKcal,
        })),
      count: async () => opts.meals.length,
    },
    dailyWorkoutLog: {
      findMany: async () =>
        opts.workouts.map((w) => ({
          date: parseCalendarDate(w.date),
          completed: w.completed,
        })),
      count: async () => opts.workouts.filter((w) => w.completed).length,
    },
    bodyMetricLog: {
      count: async () => 0,
    },
    userBadge: {
      findMany: async () => [],
      createMany: async () => ({ count: 0 }),
    },
    weeklyWorkoutSchedule: {
      findMany: async () =>
        Array.from({ length: 7 }, (_, dayOfWeek) => ({
          dayOfWeek,
          isRestDay: restSet.has(dayOfWeek),
        })),
    },
  } as unknown as PrismaClient;
}

describe("computeStreaksAndBadges", () => {
  it("respects WeeklyWorkoutSchedule rest days without breaking workout streak", async () => {
    const today = getTodayDateKey("UTC");
    const yesterday = shiftKey(today, -1);
    const twoDaysAgo = shiftKey(today, -2);
    const yesterdayDow = parseCalendarDate(yesterday).getUTCDay();

    const prisma = createStreaksMockPrisma({
      meals: [],
      workouts: [
        { date: today, completed: true },
        { date: twoDaysAgo, completed: true },
      ],
      restDaysOfWeek: [yesterdayDow],
    });

    const { streaks } = await computeStreaksAndBadges(prisma, {
      id: "u1",
      role: Role.USER,
      dailyCalorieGoal: 2000,
      timezone: "UTC",
    });

    expect(streaks?.workoutStreak).toBe(2);
  });

  it("counts only completed days for calorie/perfect-day streaks and resets to 0 immediately when today exceeds goal", async () => {
    const today = getTodayDateKey("UTC");
    const d1 = shiftKey(today, -1);
    const d2 = shiftKey(today, -2);

    // Case 1: Today is in progress (under goal) -> should NOT count today, should count 2 completed days
    const inProgressPrisma = createStreaksMockPrisma({
      meals: [
        { date: d2, totalKcal: 1800 },
        { date: d1, totalKcal: 1900 },
        { date: today, totalKcal: 600 },
      ],
      workouts: [
        { date: d2, completed: true },
        { date: d1, completed: true },
        { date: today, completed: true },
      ],
    });

    const inProgress = await computeStreaksAndBadges(inProgressPrisma, {
      id: "u1",
      role: Role.USER,
      dailyCalorieGoal: 2000,
      timezone: "UTC",
    });
    expect(inProgress.streaks?.calorieStreak).toBe(2);
    expect(inProgress.streaks?.perfectDayStreak).toBe(2);

    // Case 2: Today goes over calorie goal -> calorieStreak and perfectDayStreak immediately drop to 0
    const overGoalPrisma = createStreaksMockPrisma({
      meals: [
        { date: d2, totalKcal: 1800 },
        { date: d1, totalKcal: 1900 },
        { date: today, totalKcal: 2400 },
      ],
      workouts: [
        { date: d2, completed: true },
        { date: d1, completed: true },
        { date: today, completed: true },
      ],
    });

    const overGoal = await computeStreaksAndBadges(overGoalPrisma, {
      id: "u1",
      role: Role.USER,
      dailyCalorieGoal: 2000,
      timezone: "UTC",
    });
    expect(overGoal.streaks?.calorieStreak).toBe(0);
    expect(overGoal.streaks?.perfectDayStreak).toBe(0);
  });
});

describe("awardEligibleBadges dynamic body & metabolic badges", () => {
  function createStatefulBadgePrisma(initial: {
    weight: number | null;
    height: number | null;
    dateOfBirth: Date | null;
    gender: Gender | null;
    targetWeight: number | null;
    activityLevel: ActivityLevel;
    dailyCalorieGoal: number;
    metricsCount?: number;
  }) {
    const state = { ...initial };
    const badges = new Map<string, Date>();

    const prisma = {
      mealLog: {
        findMany: async () => [],
        count: async () => 0,
      },
      dailyWorkoutLog: {
        findMany: async () => [],
        count: async () => 0,
      },
      bodyMetricLog: {
        count: async () => state.metricsCount ?? 1,
        findFirst: async () =>
          state.weight !== null && state.height !== null
            ? {
                weight: state.weight,
                height: state.height,
                bmi: null,
                bmr: null,
              }
            : null,
      },
      user: {
        findUnique: async () => ({
          weight: state.weight,
          height: state.height,
          dateOfBirth: state.dateOfBirth,
          gender: state.gender,
          targetWeight: state.targetWeight,
          activityLevel: state.activityLevel,
          dailyCalorieGoal: state.dailyCalorieGoal,
        }),
      },
      userBadge: {
        findMany: async () =>
          Array.from(badges.entries()).map(([badgeKey, earnedAt]) => ({
            badgeKey,
            earnedAt,
          })),
        createMany: async ({
          data,
        }: {
          data: Array<{ userId: string; badgeKey: string }>;
        }) => {
          for (const row of data) {
            if (!badges.has(row.badgeKey)) {
              badges.set(row.badgeKey, new Date());
            }
          }
          return { count: data.length };
        },
        deleteMany: async ({
          where,
        }: {
          where: { userId: string; badgeKey: { in: string[] } };
        }) => {
          let count = 0;
          for (const key of where.badgeKey.in) {
            if (badges.delete(key)) count += 1;
          }
          return { count };
        },
      },
      weeklyWorkoutSchedule: {
        findMany: async () => [],
      },
    } as unknown as PrismaClient;

    return { prisma, state, badges };
  }

  it("awards PERFECT_BMI, OPTIMAL_BMR, BODY_BALANCE_MASTER, GOAL_WEIGHT_ACHIEVED, and SUSTAINABLE_GOAL when in range, and removes them when out of range", async () => {
    const dob = new Date(Date.UTC(1996, 0, 1));
    // 175 cm, 68 kg -> BMI = 22.2 (perfect 18.5-24.9), BMR ~ 1633 (within 8% of ideal 1618), TDEE ~ 2531
    const { prisma, state, badges } = createStatefulBadgePrisma({
      weight: 68,
      height: 175,
      dateOfBirth: dob,
      gender: Gender.MAN,
      targetWeight: 68.2,
      activityLevel: ActivityLevel.MODERATE,
      dailyCalorieGoal: 2200,
    });

    await awardEligibleBadges(prisma, {
      id: "u1",
      role: Role.USER,
      dailyCalorieGoal: state.dailyCalorieGoal,
      timezone: "UTC",
    });

    expect(badges.has("FIRST_METRIC")).toBe(true);
    expect(badges.has("PERFECT_BMI")).toBe(true);
    expect(badges.has("OPTIMAL_BMR")).toBe(true);
    expect(badges.has("BODY_BALANCE_MASTER")).toBe(true);
    expect(badges.has("GOAL_WEIGHT_ACHIEVED")).toBe(true);
    expect(badges.has("SUSTAINABLE_GOAL")).toBe(true);

    // Weight drops too low: 50 kg -> BMI = 16.3 (low), BMR drops > 8% below ideal, drifts from targetWeight
    state.weight = 50;
    await awardEligibleBadges(prisma, {
      id: "u1",
      role: Role.USER,
      dailyCalorieGoal: state.dailyCalorieGoal,
      timezone: "UTC",
    });

    expect(badges.has("FIRST_METRIC")).toBe(true); // permanent milestone remains
    expect(badges.has("PERFECT_BMI")).toBe(false);
    expect(badges.has("OPTIMAL_BMR")).toBe(false);
    expect(badges.has("BODY_BALANCE_MASTER")).toBe(false);
    expect(badges.has("GOAL_WEIGHT_ACHIEVED")).toBe(false);

    // Weight rises too high: 92 kg -> BMI = 30.0 (high), BMR > 8% above ideal, and crash calorie goal 900 kcal
    state.weight = 92;
    state.dailyCalorieGoal = 900;
    await awardEligibleBadges(prisma, {
      id: "u1",
      role: Role.USER,
      dailyCalorieGoal: state.dailyCalorieGoal,
      timezone: "UTC",
    });

    expect(badges.has("PERFECT_BMI")).toBe(false);
    expect(badges.has("OPTIMAL_BMR")).toBe(false);
    expect(badges.has("BODY_BALANCE_MASTER")).toBe(false);
    expect(badges.has("SUSTAINABLE_GOAL")).toBe(false);

    // Weight returns to healthy 68 kg and sustainable goal 2200 -> badges are re-awarded
    state.weight = 68;
    state.dailyCalorieGoal = 2200;
    await awardEligibleBadges(prisma, {
      id: "u1",
      role: Role.USER,
      dailyCalorieGoal: state.dailyCalorieGoal,
      timezone: "UTC",
    });

    expect(badges.has("PERFECT_BMI")).toBe(true);
    expect(badges.has("OPTIMAL_BMR")).toBe(true);
    expect(badges.has("BODY_BALANCE_MASTER")).toBe(true);
    expect(badges.has("GOAL_WEIGHT_ACHIEVED")).toBe(true);
    expect(badges.has("SUSTAINABLE_GOAL")).toBe(true);
  });
});
