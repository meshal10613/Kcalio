import type { PrismaClient } from "../../generated/prisma/client";
import { DEFAULT_TIMEZONE, getTodayDateKey, toDateKey } from "../../lib/nutrition";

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
    key: "PERFECT_DAY_1",
    title: "Dual Victory",
    description: "Hit both your workout and calorie goal on the same day.",
    category: "perfect",
    tier: "bronze",
  },
  {
    key: "PERFECT_STREAK_7",
    title: "Unstoppable Week",
    description: "Completed both workout and calorie goals for 7 straight days.",
    category: "perfect",
    tier: "gold",
  },
  {
    key: "WEIGHT_LOGGER",
    title: "Body Architect",
    description: "Tracked 3 or more body weight & height measurements.",
    category: "metrics",
    tier: "silver",
  },
];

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

function hasQueryRaw(
  prisma: PrismaClient
): prisma is PrismaClient & {
  $queryRaw: <T = unknown>(
    strings: TemplateStringsArray,
    ...values: unknown[]
  ) => Promise<T>;
} {
  return (
    typeof (prisma as unknown as { $queryRaw?: unknown }).$queryRaw ===
    "function"
  );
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
  if (totalCompletedWorkoutsCount >= 1) qualifiedKeys.add("FIRST_WORKOUT");
  if (workoutStreak >= 3) qualifiedKeys.add("WORKOUT_STREAK_3");
  if (workoutStreak >= 7) qualifiedKeys.add("WORKOUT_STREAK_7");
  if (calorieStreak >= 3) qualifiedKeys.add("CALORIE_STREAK_3");
  if (calorieStreak >= 7) qualifiedKeys.add("CALORIE_STREAK_7");
  if (perfectDayStreak >= 1) qualifiedKeys.add("PERFECT_DAY_1");
  if (perfectDayStreak >= 7) qualifiedKeys.add("PERFECT_STREAK_7");
  if (totalMetricsCount >= 3) qualifiedKeys.add("WEIGHT_LOGGER");

  return { streaks, existingBadges, qualifiedKeys };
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
  if (user.role === "ADMIN") return;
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

  if (newlyEarned.length > 0) {
    await prisma.userBadge.createMany({
      data: newlyEarned.map((badgeKey) => ({
        userId: user.id,
        badgeKey,
      })),
      skipDuplicates: true,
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
}> {
  if (user.role === "ADMIN") {
    return { streaks: null, badges: [] };
  }

  if (
    typeof prisma.userBadge?.findMany !== "function" ||
    typeof prisma.mealLog?.count !== "function" ||
    typeof prisma.dailyWorkoutLog?.count !== "function" ||
    typeof prisma.bodyMetricLog?.count !== "function"
  ) {
    return { streaks: null, badges: [] };
  }

  const { streaks, existingBadges } = await loadStreakInputs(prisma, user);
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

  return { streaks, badges };
}
