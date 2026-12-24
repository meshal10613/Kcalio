import { describe, expect, it } from "vitest";
import { Role } from "../src/app/lib/nutrition";
import type { PrismaClient } from "../src/app/generated/prisma/client";
import { getTodayDateKey, parseCalendarDate, toDateKey } from "../src/app/lib/nutrition";
import { computeStreaksAndBadges } from "../src/app/modules/streaks/streaks.service";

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
