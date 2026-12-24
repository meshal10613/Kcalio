import type { PrismaClient } from "../../../generated/prisma/client";
import {
  ACTIVITY_MULTIPLIER,
  ActivityLevel,
  DEFAULT_TIMEZONE,
  Gender,
  Role,
  calculateAge,
  calculateBmi,
  calculateBmr,
  getTodayDateKey,
  toDateKey,
} from "../../lib/nutrition";

export interface DailyStreaksSummary {
  workoutStreak: number;
  calorieStreak: number;
  perfectDayStreak: number;
  todayStatus: {
    date: string;
    workoutCompleted: boolean;
    calorieWithinGoal: boolean;
    perfectDay: boolean;
    totalPlannedWorkouts: number;
    completedWorkouts: number;
    totalIntakeKcal: number;
    dailyCalorieGoal: number;
  };
}

export interface MilestoneBadgeDTO {
  key: string;
  title: string;
  description: string;
  category: "workout" | "calorie" | "perfect" | "metrics";
  tier: "bronze" | "silver" | "gold";
  earned: boolean;
  earnedAt: string | null;
}

export const MILESTONE_BADGE_CATALOG: ReadonlyArray<{
  key: string;
  title: string;
  description: string;
  category: "workout" | "calorie" | "perfect" | "metrics";
  tier: "bronze" | "silver" | "gold";
}> = [
  {
    key: "FIRST_MEAL",
    title: "First Fuel",
    description: "Logged your very first meal entry.",
    category: "calorie",
    tier: "bronze",
  },
  {
    key: "FIRST_WORKOUT",
    title: "First Rep",
    description: "Completed your first workout session.",
    category: "workout",
    tier: "bronze",
  },
  {
    key: "WORKOUT_STREAK_3",
    title: "Momentum Builder",
    description: "Completed all planned workouts for 3 consecutive days.",
    category: "workout",
    tier: "silver",
  },
  {
    key: "WORKOUT_STREAK_7",
    title: "Iron Discipline",
    description: "Completed all planned workouts for 7 consecutive days.",
    category: "workout",
    tier: "gold",
  },
  {
    key: "WORKOUT_STREAK_10",
    title: "10-Day Warrior",
    description: "Completed all planned workouts for 10 consecutive days.",
    category: "workout",
    tier: "silver",
  },
  {
    key: "WORKOUT_STREAK_15",
    title: "Fortnight Force",
    description: "Completed all planned workouts for 15 consecutive days.",
    category: "workout",
    tier: "silver",
  },
  {
    key: "WORKOUT_STREAK_21",
    title: "21-Day Habit",
    description: "Completed all planned workouts for 21 consecutive days.",
    category: "workout",
    tier: "silver",
  },
  {
    key: "WORKOUT_STREAK_30",
    title: "Monthly Titan",
    description: "Completed all planned workouts for 30 consecutive days.",
    category: "workout",
    tier: "gold",
  },
  {
    key: "WORKOUT_STREAK_50",
    title: "Fifty-Day Phoenix",
    description: "Completed all planned workouts for 50 consecutive days.",
    category: "workout",
    tier: "gold",
  },
  {
    key: "WORKOUT_STREAK_60",
    title: "Two-Month Forge",
    description: "Completed all planned workouts for 60 consecutive days.",
    category: "workout",
    tier: "gold",
  },
  {
    key: "WORKOUT_STREAK_90",
    title: "Quarter Champion",
    description: "Completed all planned workouts for 90 consecutive days.",
    category: "workout",
    tier: "gold",
  },
  {
    key: "WORKOUT_STREAK_100",
    title: "Centurion Legend",
    description: "Completed all planned workouts for 100 consecutive days.",
    category: "workout",
    tier: "gold",
  },
  {
    key: "CALORIE_STREAK_3",
    title: "Portion Pro",
    description: "Stayed within your calorie goal for 3 consecutive days.",
    category: "calorie",
    tier: "silver",
  },
  {
    key: "CALORIE_STREAK_7",
    title: "Macro Master",
    description: "Stayed within your calorie goal for 7 consecutive days.",
    category: "calorie",
    tier: "gold",
  },
  {
    key: "CALORIE_STREAK_10",
    title: "10-Day Precision",
    description: "Stayed within your calorie goal for 10 consecutive days.",
    category: "calorie",
    tier: "silver",
  },
  {
    key: "CALORIE_STREAK_15",
    title: "Half-Month Harmony",
    description: "Stayed within your calorie goal for 15 consecutive days.",
    category: "calorie",
    tier: "silver",
  },
  {
    key: "CALORIE_STREAK_21",
    title: "21-Day Routine",
    description: "Stayed within your calorie goal for 21 consecutive days.",
    category: "calorie",
    tier: "silver",
  },
  {
    key: "CALORIE_STREAK_30",
    title: "30-Day Alchemist",
    description: "Stayed within your calorie goal for 30 consecutive days.",
    category: "calorie",
    tier: "gold",
  },
  {
    key: "CALORIE_STREAK_50",
    title: "Golden Balance",
    description: "Stayed within your calorie goal for 50 consecutive days.",
    category: "calorie",
    tier: "gold",
  },
  {
    key: "CALORIE_STREAK_60",
    title: "Two-Month Balance",
    description: "Stayed within your calorie goal for 60 consecutive days.",
    category: "calorie",
    tier: "gold",
  },
  {
    key: "CALORIE_STREAK_90",
    title: "Quarter Mastery",
    description: "Stayed within your calorie goal for 90 consecutive days.",
    category: "calorie",
    tier: "gold",
  },
  {
    key: "CALORIE_STREAK_100",
    title: "Eternal Fuel",
    description: "Stayed within your calorie goal for 100 consecutive days.",
    category: "calorie",
    tier: "gold",
  },
  {
    key: "PERFECT_DAY_1",
    title: "Dual Victory",
    description: "Hit both your workout and calorie goal on the same day.",
    category: "perfect",
    tier: "bronze",
  },
  {
    key: "PERFECT_STREAK_3",
    title: "Triple Balance",
    description: "Completed both workout and calorie goals for 3 straight days.",
    category: "perfect",
    tier: "silver",
  },
  {
    key: "PERFECT_STREAK_7",
    title: "Unstoppable Week",
    description: "Completed both workout and calorie goals for 7 straight days.",
    category: "perfect",
    tier: "gold",
  },
  {
    key: "PERFECT_STREAK_10",
    title: "10-Day Sovereign",
    description: "Completed both workout and calorie goals for 10 straight days.",
    category: "perfect",
    tier: "silver",
  },
  {
    key: "PERFECT_STREAK_15",
    title: "15-Day Apex",
    description: "Completed both workout and calorie goals for 15 straight days.",
    category: "perfect",
    tier: "silver",
  },
  {
    key: "PERFECT_STREAK_21",
    title: "21-Day Synergy",
    description: "Completed both workout and calorie goals for 21 straight days.",
    category: "perfect",
    tier: "silver",
  },
  {
    key: "PERFECT_STREAK_30",
    title: "30-Day Paragon",
    description: "Completed both workout and calorie goals for 30 straight days.",
    category: "perfect",
    tier: "gold",
  },
  {
    key: "PERFECT_STREAK_50",
    title: "50-Day Immortal",
    description: "Completed both workout and calorie goals for 50 straight days.",
    category: "perfect",
    tier: "gold",
  },
  {
    key: "PERFECT_STREAK_60",
    title: "60-Day Apex",
    description: "Completed both workout and calorie goals for 60 straight days.",
    category: "perfect",
    tier: "gold",
  },
  {
    key: "PERFECT_STREAK_90",
    title: "90-Day Legend",
    description: "Completed both workout and calorie goals for 90 straight days.",
    category: "perfect",
    tier: "gold",
  },
  {
    key: "PERFECT_STREAK_100",
    title: "100-Day Ascendant",
    description: "Completed both workout and calorie goals for 100 straight days.",
    category: "perfect",
    tier: "gold",
  },
  {
    key: "MEAL_LOGGER_10",
    title: "Meal Planner",
    description: "Logged 10 or more meal entries.",
    category: "calorie",
    tier: "bronze",
  },
  {
    key: "MEAL_LOGGER_25",
    title: "Nutrition Tracker",
    description: "Logged 25 or more meal entries.",
    category: "calorie",
    tier: "silver",
  },
  {
    key: "MEAL_LOGGER_50",
    title: "Macro Student",
    description: "Logged 50 or more meal entries.",
    category: "calorie",
    tier: "silver",
  },
  {
    key: "MEAL_LOGGER_100",
    title: "Culinary Scholar",
    description: "Logged 100 or more meal entries.",
    category: "calorie",
    tier: "gold",
  },
  {
    key: "MEAL_LOGGER_250",
    title: "Nutrition Sage",
    description: "Logged 250 or more meal entries.",
    category: "calorie",
    tier: "gold",
  },
  {
    key: "MEAL_LOGGER_500",
    title: "Grand Dietitian",
    description: "Logged 500 or more meal entries.",
    category: "calorie",
    tier: "gold",
  },
  {
    key: "WORKOUT_FINISHER_10",
    title: "Steady Starter",
    description: "Completed 10 or more workout sessions.",
    category: "workout",
    tier: "bronze",
  },
  {
    key: "WORKOUT_FINISHER_25",
    title: "Gym Regular",
    description: "Completed 25 or more workout sessions.",
    category: "workout",
    tier: "silver",
  },
  {
    key: "WORKOUT_FINISHER_50",
    title: "Iron Veteran",
    description: "Completed 50 or more workout sessions.",
    category: "workout",
    tier: "gold",
  },
  {
    key: "WORKOUT_FINISHER_100",
    title: "Centurion Lifter",
    description: "Completed 100 or more workout sessions.",
    category: "workout",
    tier: "gold",
  },
  {
    key: "WORKOUT_FINISHER_250",
    title: "Gym Mythic",
    description: "Completed 250 or more workout sessions.",
    category: "workout",
    tier: "gold",
  },
  {
    key: "FIRST_METRIC",
    title: "Baseline Set",
    description: "Recorded your first body weight & height measurement.",
    category: "metrics",
    tier: "bronze",
  },
  {
    key: "WEIGHT_LOGGER",
    title: "Body Architect",
    description: "Tracked 3 or more body weight & height measurements.",
    category: "metrics",
    tier: "silver",
  },
  {
    key: "WEIGHT_LOGGER_7",
    title: "Weekly Tracker",
    description: "Tracked 7 or more body weight & height measurements.",
    category: "metrics",
    tier: "silver",
  },
  {
    key: "WEIGHT_LOGGER_10",
    title: "Precision Sculptor",
    description: "Tracked 10 or more body weight & height measurements.",
    category: "metrics",
    tier: "gold",
  },
  {
    key: "WEIGHT_LOGGER_30",
    title: "Monthly Analyst",
    description: "Tracked 30 or more body weight & height measurements.",
    category: "metrics",
    tier: "gold",
  },
  {
    key: "WEIGHT_LOGGER_60",
    title: "Body Master",
    description: "Tracked 60 or more body weight & height measurements.",
    category: "metrics",
    tier: "gold",
  },
  {
    key: "PERFECT_BMI",
    title: "Ideal BMI",
    description: "Maintained a healthy BMI within the ideal 18.5 – 24.9 range.",
    category: "metrics",
    tier: "gold",
  },
  {
    key: "OPTIMAL_BMR",
    title: "Metabolic Prime",
    description: "BMR is balanced within ±8% of your ideal-BMI metabolic baseline.",
    category: "metrics",
    tier: "gold",
  },
  {
    key: "BODY_BALANCE_MASTER",
    title: "Metabolic Harmony",
    description: "Achieved both an ideal BMI and optimal BMR simultaneously.",
    category: "metrics",
    tier: "gold",
  },
  {
    key: "GOAL_WEIGHT_ACHIEVED",
    title: "Target Reached",
    description: "Current weight is within 0.5 kg of your personal target weight.",
    category: "metrics",
    tier: "gold",
  },
  {
    key: "SUSTAINABLE_GOAL",
    title: "Sustainable Target",
    description: "Daily calorie goal is aligned within a healthy 75% – 125% TDEE range.",
    category: "calorie",
    tier: "silver",
  },
];

/**
 * Dynamic status badges are earned while the user's current metrics/goals
 * meet the criteria and automatically removed if they fall out of range.
 */
export const DYNAMIC_BADGE_KEYS = new Set<string>([
  "PERFECT_BMI",
  "OPTIMAL_BMR",
  "BODY_BALANCE_MASTER",
  "GOAL_WEIGHT_ACHIEVED",
  "SUSTAINABLE_GOAL",
]);

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const parts = dateKey.split("-").map(Number);
  const y = parts[0] ?? 2026;
  const m = parts[1] ?? 1;
  const d = parts[2] ?? 1;
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays, 12, 0, 0));
  return toDateKey(dt);
}

function getDayOfWeek(dateKey: string): number {
  const parts = dateKey.split("-").map(Number);
  const y = parts[0] ?? 2026;
  const m = parts[1] ?? 1;
  const d = parts[2] ?? 1;
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay();
}

function countWorkoutStreak(
  todayKey: string,
  isWorkoutDone: (dateKey: string) => boolean,
  isRestDayBridge: (dateKey: string) => boolean,
  maxLookbackDays = 120
): number {
  let cursor =
    isWorkoutDone(todayKey) || isRestDayBridge(todayKey)
      ? todayKey
      : shiftDateKey(todayKey, -1);

  let streak = 0;
  for (let i = 0; i < maxLookbackDays; i += 1) {
    if (isWorkoutDone(cursor)) {
      streak += 1;
    } else if (!isRestDayBridge(cursor)) {
      break;
    }
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

function countCompletedDayStreak(
  todayKey: string,
  todayExceededGoal: boolean,
  dayPredicate: (dateKey: string) => boolean,
  maxLookbackDays = 120
): number {
  if (todayExceededGoal) {
    return 0;
  }

  let cursor = shiftDateKey(todayKey, -1);
  let streak = 0;
  for (let i = 0; i < maxLookbackDays; i += 1) {
    if (!dayPredicate(cursor)) break;
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

async function loadStreakInputs(
  prisma: PrismaClient,
  user: {
    id: string;
    role: string;
    dailyCalorieGoal: number;
    timezone?: string | null;
  }
) {
  const tz = user.timezone || DEFAULT_TIMEZONE;
  const todayKey = getTodayDateKey(tz);
  const lookbackStartKey = shiftDateKey(todayKey, -120);
  const lookbackStart = new Date(`${lookbackStartKey}T00:00:00.000Z`);
  const todayEnd = new Date(`${todayKey}T23:59:59.999Z`);

  const mealByDay = new Map<string, number>();
  const workoutByDay = new Map<string, { total: number; completed: number }>();

  const [
    totalMealsCount,
    totalCompletedWorkoutsCount,
    totalMetricsCount,
    existingBadges,
    scheduleRows,
    userProfile,
    latestMetric,
  ] = await Promise.all([
    prisma.mealLog.count({ where: { userId: user.id } }),
    prisma.dailyWorkoutLog.count({ where: { userId: user.id, completed: true } }),
    prisma.bodyMetricLog.count({ where: { userId: user.id } }),
    prisma.userBadge.findMany({
      where: { userId: user.id },
      select: { badgeKey: true, earnedAt: true },
    }),
    typeof prisma.weeklyWorkoutSchedule?.findMany === "function"
      ? prisma.weeklyWorkoutSchedule.findMany({
          where: { userId: user.id },
          select: { dayOfWeek: true, isRestDay: true },
        })
      : Promise.resolve([]),
    typeof prisma.user?.findUnique === "function"
      ? prisma.user.findUnique({
          where: { id: user.id },
          select: {
            weight: true,
            height: true,
            dateOfBirth: true,
            gender: true,
            targetWeight: true,
            activityLevel: true,
            dailyCalorieGoal: true,
          },
        })
      : Promise.resolve(null),
    typeof prisma.bodyMetricLog?.findFirst === "function"
      ? prisma.bodyMetricLog.findFirst({
          where: { userId: user.id },
          orderBy: [{ date: "desc" }],
          select: { weight: true, height: true, bmi: true, bmr: true },
        })
      : Promise.resolve(null),
  ]);

  if (
    typeof (prisma as unknown as { $queryRaw?: unknown }).$queryRaw ===
    "function"
  ) {
    const queryRaw = (
      prisma as unknown as {
        $queryRaw: <T = unknown>(
          strings: TemplateStringsArray,
          ...values: unknown[]
        ) => Promise<T>;
      }
    ).$queryRaw.bind(prisma);
    const [mealAgg, workoutAgg] = await Promise.all([
      queryRaw<Array<{ date: Date; totalKcal: number }>>`
        SELECT "date", COALESCE(SUM("totalKcal"), 0)::double precision AS "totalKcal"
        FROM "MealLog"
        WHERE "userId" = ${user.id} AND "date" >= ${lookbackStart} AND "date" <= ${todayEnd}
        GROUP BY "date"
      `,
      queryRaw<
        Array<{ date: Date; total: number; completed: number }>
      >`
        SELECT "date",
               COUNT(*)::int AS "total",
               COALESCE(SUM(CASE WHEN "completed" THEN 1 ELSE 0 END), 0)::int AS "completed"
        FROM "DailyWorkoutLog"
        WHERE "userId" = ${user.id} AND "date" >= ${lookbackStart} AND "date" <= ${todayEnd}
        GROUP BY "date"
      `,
    ]);

    for (const row of mealAgg) {
      const key = toDateKey(new Date(row.date));
      mealByDay.set(key, Number(row.totalKcal) || 0);
    }
    for (const row of workoutAgg) {
      const key = toDateKey(new Date(row.date));
      workoutByDay.set(key, {
        total: Number(row.total) || 0,
        completed: Number(row.completed) || 0,
      });
    }
  } else {
    const [meals, workouts] = await Promise.all([
      prisma.mealLog.findMany({
        where: { userId: user.id, date: { gte: lookbackStart, lte: todayEnd } },
        select: { date: true, totalKcal: true },
      }),
      prisma.dailyWorkoutLog.findMany({
        where: { userId: user.id, date: { gte: lookbackStart, lte: todayEnd } },
        select: { date: true, completed: true },
      }),
    ]);

    for (const m of meals) {
      const key = toDateKey(m.date);
      mealByDay.set(key, (mealByDay.get(key) ?? 0) + m.totalKcal);
    }
    for (const w of workouts) {
      const key = toDateKey(w.date);
      const prev = workoutByDay.get(key) ?? { total: 0, completed: 0 };
      prev.total += 1;
      if (w.completed) prev.completed += 1;
      workoutByDay.set(key, prev);
    }
  }

  const restDaysOfWeek = new Set<number>(
    scheduleRows.filter((r) => r.isRestDay).map((r) => r.dayOfWeek)
  );

  const isWorkoutDone = (key: string) => {
    const entry = workoutByDay.get(key);
    return Boolean(entry && entry.total > 0 && entry.completed === entry.total);
  };

  const isRestDayBridge = (key: string) => {
    if (!restDaysOfWeek.has(getDayOfWeek(key))) return false;
    const entry = workoutByDay.get(key);
    return !entry || entry.total === 0;
  };

  const isCalorieWithinGoal = (key: string) => {
    const kcal = mealByDay.get(key) ?? 0;
    return kcal > 0 && kcal <= user.dailyCalorieGoal;
  };

  const isPerfectDay = (key: string) =>
    (isWorkoutDone(key) || isRestDayBridge(key)) && isCalorieWithinGoal(key);

  const todayIntake = mealByDay.get(todayKey) ?? 0;
  const todayExceededGoal = todayIntake > user.dailyCalorieGoal;

  const workoutStreak = countWorkoutStreak(
    todayKey,
    isWorkoutDone,
    isRestDayBridge
  );
  const calorieStreak = countCompletedDayStreak(
    todayKey,
    todayExceededGoal,
    isCalorieWithinGoal
  );
  const perfectDayStreak = countCompletedDayStreak(
    todayKey,
    todayExceededGoal,
    isPerfectDay
  );

  const todayWorkout = workoutByDay.get(todayKey) ?? { total: 0, completed: 0 };

  const streaks: DailyStreaksSummary = {
    workoutStreak,
    calorieStreak,
    perfectDayStreak,
    todayStatus: {
      date: todayKey,
      workoutCompleted: isWorkoutDone(todayKey),
      calorieWithinGoal: isCalorieWithinGoal(todayKey),
      perfectDay: isPerfectDay(todayKey),
      totalPlannedWorkouts: todayWorkout.total,
      completedWorkouts: todayWorkout.completed,
      totalIntakeKcal: todayIntake,
      dailyCalorieGoal: user.dailyCalorieGoal,
    },
  };

  const qualifiedKeys = new Set<string>();
  if (totalMealsCount >= 1) qualifiedKeys.add("FIRST_MEAL");
  for (const n of [10, 25, 50, 100, 250, 500] as const) {
    if (totalMealsCount >= n) qualifiedKeys.add(`MEAL_LOGGER_${n}`);
  }

  if (totalCompletedWorkoutsCount >= 1) qualifiedKeys.add("FIRST_WORKOUT");
  for (const n of [10, 25, 50, 100, 250] as const) {
    if (totalCompletedWorkoutsCount >= n)
      qualifiedKeys.add(`WORKOUT_FINISHER_${n}`);
  }

  for (const days of [3, 7, 10, 15, 21, 30, 50, 60, 90, 100] as const) {
    if (workoutStreak >= days) qualifiedKeys.add(`WORKOUT_STREAK_${days}`);
    if (calorieStreak >= days) qualifiedKeys.add(`CALORIE_STREAK_${days}`);
  }

  if (perfectDayStreak >= 1) qualifiedKeys.add("PERFECT_DAY_1");
  for (const days of [3, 7, 10, 15, 21, 30, 50, 60, 90, 100] as const) {
    if (perfectDayStreak >= days) qualifiedKeys.add(`PERFECT_STREAK_${days}`);
  }

  if (totalMetricsCount >= 1) qualifiedKeys.add("FIRST_METRIC");
  if (totalMetricsCount >= 3) qualifiedKeys.add("WEIGHT_LOGGER");
  for (const n of [7, 10, 30, 60] as const) {
    if (totalMetricsCount >= n) qualifiedKeys.add(`WEIGHT_LOGGER_${n}`);
  }

  // Dynamic body & metabolic status badges (earned when in range, removed when out of range)
  const currentWeight = latestMetric?.weight ?? userProfile?.weight ?? null;
  const currentHeight = latestMetric?.height ?? userProfile?.height ?? null;
  const currentBmi =
    calculateBmi(currentWeight, currentHeight) ?? latestMetric?.bmi ?? null;
  const currentAge = calculateAge(userProfile?.dateOfBirth ?? null);
  const currentGender = (userProfile?.gender as Gender | null) ?? null;
  const currentBmr =
    calculateBmr({
      weightKg: currentWeight,
      heightCm: currentHeight,
      age: currentAge,
      gender: currentGender,
    }) ??
    latestMetric?.bmr ??
    null;

  if (currentBmi !== null && currentBmi >= 18.5 && currentBmi <= 24.9) {
    qualifiedKeys.add("PERFECT_BMI");
  }

  if (
    currentBmr !== null &&
    currentBmr >= 900 &&
    currentHeight &&
    currentHeight > 0 &&
    currentAge !== null &&
    currentGender
  ) {
    const heightM = currentHeight / 100;
    const idealWeightKg = 21.7 * heightM * heightM;
    const idealBmr = calculateBmr({
      weightKg: idealWeightKg,
      heightCm: currentHeight,
      age: currentAge,
      gender: currentGender,
    });
    if (idealBmr && idealBmr > 0) {
      const relativeDiff = Math.abs(currentBmr - idealBmr) / idealBmr;
      if (relativeDiff <= 0.08) {
        qualifiedKeys.add("OPTIMAL_BMR");
      }
    }
  }

  if (qualifiedKeys.has("PERFECT_BMI") && qualifiedKeys.has("OPTIMAL_BMR")) {
    qualifiedKeys.add("BODY_BALANCE_MASTER");
  }

  if (
    currentWeight !== null &&
    userProfile?.targetWeight !== null &&
    userProfile?.targetWeight !== undefined &&
    userProfile.targetWeight > 0 &&
    Math.abs(currentWeight - userProfile.targetWeight) <= 0.5
  ) {
    qualifiedKeys.add("GOAL_WEIGHT_ACHIEVED");
  }

  if (currentBmr !== null && currentBmr > 0) {
    const activity =
      (userProfile?.activityLevel as ActivityLevel | null) ??
      ActivityLevel.MODERATE;
    const tdee = Math.round(
      currentBmr * (ACTIVITY_MULTIPLIER[activity] ?? 1.55)
    );
    const goalKcal = userProfile?.dailyCalorieGoal ?? user.dailyCalorieGoal;
    const minSafeGoal = Math.max(1200, Math.round(tdee * 0.75));
    const maxSafeGoal = Math.round(tdee * 1.25);
    if (goalKcal >= minSafeGoal && goalKcal <= maxSafeGoal) {
      qualifiedKeys.add("SUSTAINABLE_GOAL");
    }
  }

  return {
    streaks,
    existingBadges,
    qualifiedKeys,
    counts: {
      totalMealsCount,
      totalCompletedWorkoutsCount,
    },
  };
}

export async function awardEligibleBadges(
  prisma: PrismaClient,
  user: {
    id: string;
    role: string;
    dailyCalorieGoal: number;
    timezone?: string | null;
  }
): Promise<void> {
  if (user.role === Role.ADMIN) return;
  if (
    typeof prisma.userBadge?.findMany !== "function" ||
    typeof prisma.mealLog?.count !== "function" ||
    typeof prisma.dailyWorkoutLog?.count !== "function" ||
    typeof prisma.bodyMetricLog?.count !== "function"
  ) {
    return;
  }

  const { existingBadges, qualifiedKeys } = await loadStreakInputs(
    prisma,
    user
  );
  const existingSet = new Set(existingBadges.map((b) => b.badgeKey));
  const newlyEarned = Array.from(qualifiedKeys).filter(
    (k) => !existingSet.has(k)
  );
  const revokedKeys = existingBadges
    .map((b) => b.badgeKey)
    .filter((k) => DYNAMIC_BADGE_KEYS.has(k) && !qualifiedKeys.has(k));

  if (newlyEarned.length > 0) {
    await prisma.userBadge.createMany({
      data: newlyEarned.map((badgeKey) => ({
        userId: user.id,
        badgeKey,
      })),
      skipDuplicates: true,
    });
  }

  if (
    revokedKeys.length > 0 &&
    typeof prisma.userBadge?.deleteMany === "function"
  ) {
    await prisma.userBadge.deleteMany({
      where: {
        userId: user.id,
        badgeKey: { in: revokedKeys },
      },
    });
  }
}

export async function computeStreaksAndBadges(
  prisma: PrismaClient,
  user: {
    id: string;
    role: string;
    dailyCalorieGoal: number;
    timezone?: string | null;
  }
): Promise<{
  streaks: DailyStreaksSummary | null;
  badges: MilestoneBadgeDTO[];
  counts: {
    totalMealsCount: number;
    totalCompletedWorkoutsCount: number;
  };
}> {
  if (user.role === Role.ADMIN) {
    return {
      streaks: null,
      badges: [],
      counts: { totalMealsCount: 0, totalCompletedWorkoutsCount: 0 },
    };
  }

  if (
    typeof prisma.userBadge?.findMany !== "function" ||
    typeof prisma.mealLog?.count !== "function" ||
    typeof prisma.dailyWorkoutLog?.count !== "function" ||
    typeof prisma.bodyMetricLog?.count !== "function"
  ) {
    return {
      streaks: null,
      badges: [],
      counts: { totalMealsCount: 0, totalCompletedWorkoutsCount: 0 },
    };
  }

  const { streaks, existingBadges, counts } = await loadStreakInputs(prisma, user);
  const existingMap = new Map(
    existingBadges.map((b) => [b.badgeKey, b.earnedAt])
  );

  const badges: MilestoneBadgeDTO[] = MILESTONE_BADGE_CATALOG.map((def) => {
    const earnedAt = existingMap.get(def.key) ?? null;
    return {
      ...def,
      earned: Boolean(earnedAt),
      earnedAt: earnedAt ? earnedAt.toISOString() : null,
    };
  });

  return { streaks, badges, counts };
}
