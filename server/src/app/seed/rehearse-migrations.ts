import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import {
  CookingStyle,
  FoodRequestStatus,
  Gender,
  MealPeriod,
  PrismaClient,
  Role,
  UserStatus,
  WorkoutSplit,
} from "../../generated/prisma/client";
import { migrateLegacyFoods, type LegacyFoodRow } from "./migrate-foods";
import {
  migrateLegacyMealPeriods,
  type LegacyMealPeriodRow,
} from "./migrate-slots";

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required for migration rehearsal.");
  }

  const pool = new Pool({ connectionString: databaseUrl });
  const db = new PrismaClient({ adapter: new PrismaPg(pool) });

  try {
    // Reset rehearsal tables cleanly
    await db.notification.deleteMany();
    await db.pushSubscription.deleteMany();
    await db.mealLog.deleteMany();
    await db.foodRequest.deleteMany();
    await db.foodItem.deleteMany();
    await db.dailyWorkoutLog.deleteMany();
    await db.bodyMetricLog.deleteMany();
    await db.session.deleteMany();
    await db.account.deleteMany();
    await db.user.deleteMany();

    const pwHash = await bcrypt.hash("RehearsalPass123!", 8);

    const admin = await db.user.create({
      data: {
        name: "Rehearsal Admin",
        email: "rehearsal-admin@kcalio.local",
        role: Role.ADMIN,
        status: UserStatus.ACTIVE,
        timezone: "Asia/Dhaka",
        gender: Gender.MAN,
        account: { create: { password: pwHash, mustChangePassword: false } },
      },
    });

    const userA = await db.user.create({
      data: {
        name: "Rehearsal User A",
        email: "rehearsal-a@kcalio.local",
        role: Role.USER,
        status: UserStatus.ACTIVE,
        timezone: "Asia/Dhaka",
        gender: Gender.MAN,
        account: { create: { password: pwHash, mustChangePassword: false } },
      },
    });

    const userB = await db.user.create({
      data: {
        name: "Rehearsal User B",
        email: "rehearsal-b@kcalio.local",
        role: Role.USER,
        status: UserStatus.ACTIVE,
        timezone: "Asia/Dhaka",
        gender: Gender.WOMAN,
        account: { create: { password: pwHash, mustChangePassword: false } },
      },
    });

    // Simulated copy of legacy pre-migration per-user FoodItem rows
    const legacyFoodRows: LegacyFoodRow[] = [
      {
        id: "legacy-food-1",
        userId: admin.id,
        userRole: Role.ADMIN,
        name: "Cooked White Rice",
        category: "Grains & Rice",
        kcalPer100g: 130,
        proteinPer100g: 2.7,
        carbsPer100g: 28.2,
        fatPer100g: 0.3,
        defaultCookingStyle: CookingStyle.STANDARD,
      },
      {
        id: "legacy-food-2",
        userId: admin.id,
        userRole: Role.ADMIN,
        name: "  cooked white rice ", // duplicate normalized name by admin -> should merge
        category: "Grains & Rice",
        kcalPer100g: 130,
        proteinPer100g: 2.7,
        carbsPer100g: 28.2,
        fatPer100g: 0.3,
        defaultCookingStyle: CookingStyle.STANDARD,
      },
      {
        id: "legacy-food-3",
        userId: admin.id,
        userRole: Role.ADMIN,
        name: "Ilish Bhuna",
        category: "Fish & Protein",
        kcalPer100g: 265,
        proteinPer100g: 19,
        carbsPer100g: 2.5,
        fatPer100g: 20,
        defaultCookingStyle: CookingStyle.RICH_BHUNA,
      },
      {
        id: "legacy-food-4",
        userId: userA.id,
        userRole: Role.USER,
        name: "Cooked White Rice", // already in admin catalog -> skipped from requests
        category: "Grains & Rice",
        kcalPer100g: 130,
        proteinPer100g: 2.7,
        carbsPer100g: 28.2,
        fatPer100g: 0.3,
        defaultCookingStyle: CookingStyle.STANDARD,
      },
      {
        id: "legacy-food-5",
        userId: userA.id,
        userRole: Role.USER,
        name: "Homemade Beef Tehari", // user-owned unique food -> becomes PENDING request
        category: "Grains & Rice",
        kcalPer100g: 235,
        proteinPer100g: 12.5,
        carbsPer100g: 26.0,
        fatPer100g: 9.0,
        defaultCookingStyle: CookingStyle.RICH_BHUNA,
      },
      {
        id: "legacy-food-6",
        userId: userB.id,
        userRole: Role.USER,
        name: "Chingri Malai Curry", // user-owned unique food -> becomes PENDING request
        category: "Fish & Protein",
        kcalPer100g: 185,
        proteinPer100g: 15.0,
        carbsPer100g: 4.0,
        fatPer100g: 12.0,
        defaultCookingStyle: CookingStyle.RICH_BHUNA,
      },
    ];

    // Simulated copy of legacy MealLog rows (with 5-period labels before slot migration)
    const mealSeed = [
      {
        userId: userA.id,
        date: new Date("2026-12-20T00:00:00.000Z"),
        legacyPeriod: "MORNING",
        foodName: "Cooked White Rice",
        grams: 200,
        cookingStyle: CookingStyle.STANDARD,
        kcalPer100g: 130,
        totalKcal: 260,
      },
      {
        userId: userA.id,
        date: new Date("2026-12-20T00:00:00.000Z"),
        legacyPeriod: "MIDDAY",
        foodName: "Ilish Bhuna",
        grams: 150,
        cookingStyle: CookingStyle.RICH_BHUNA,
        kcalPer100g: 265,
        totalKcal: 485,
      },
      {
        userId: userA.id,
        date: new Date("2026-12-20T00:00:00.000Z"),
        legacyPeriod: "AFTERNOON",
        foodName: "Homemade Beef Tehari",
        grams: 180,
        cookingStyle: CookingStyle.RICH_BHUNA,
        kcalPer100g: 235,
        totalKcal: 516,
      },
      {
        userId: userB.id,
        date: new Date("2026-12-21T00:00:00.000Z"),
        legacyPeriod: "EVENING",
        foodName: "Chingri Malai Curry",
        grams: 160,
        cookingStyle: CookingStyle.RICH_BHUNA,
        kcalPer100g: 185,
        totalKcal: 361,
      },
      {
        userId: userB.id,
        date: new Date("2026-12-21T00:00:00.000Z"),
        legacyPeriod: "SNACK",
        foodName: "Cooked White Rice",
        grams: 100,
        cookingStyle: CookingStyle.STANDARD,
        kcalPer100g: 130,
        totalKcal: 130,
      },
    ];

    const createdMeals: LegacyMealPeriodRow[] = [];
    for (const m of mealSeed) {
      // Insert with temporary LUNCH placeholder to simulate pre-migration legacyPeriod mapping
      const row = await db.mealLog.create({
        data: {
          userId: m.userId,
          date: m.date,
          period: MealPeriod.LUNCH,
          foodName: m.foodName,
          grams: m.grams,
          cookingStyle: m.cookingStyle,
          kcalPer100g: m.kcalPer100g,
          totalKcal: m.totalKcal,
          macrosEstimated: true,
        },
        select: { id: true, totalKcal: true },
      });
      createdMeals.push({
        id: row.id,
        period: m.legacyPeriod,
        totalKcal: row.totalKcal,
      });
    }

    await db.dailyWorkoutLog.create({
      data: {
        userId: userA.id,
        date: new Date("2026-12-20T00:00:00.000Z"),
        split: WorkoutSplit.FULL_BODY,
        exerciseName: "Push Up",
        targetMuscle: "Chest",
        sets: 3,
        reps: 15,
        kcalPerSet: 15,
        caloriesBurned: 45,
        completed: true,
      },
    });

    // Baseline pre-migration snapshot
    const beforeMealsAgg = await db.mealLog.aggregate({
      _count: { _all: true },
      _sum: { totalKcal: true },
    });
    const beforePerUser = await db.mealLog.groupBy({
      by: ["userId"],
      _count: { _all: true },
      _sum: { totalKcal: true },
    });

    // Execute migrations
    const foodResult = await migrateLegacyFoods(db, legacyFoodRows);
    const slotResult = await migrateLegacyMealPeriods(db, createdMeals);

    // Idempotency check (re-run)
    const foodResult2 = await migrateLegacyFoods(db, legacyFoodRows);
    const slotResult2 = await migrateLegacyMealPeriods(db, createdMeals);

    // Post-migration snapshot
    const afterMealsAgg = await db.mealLog.aggregate({
      _count: { _all: true },
      _sum: { totalKcal: true },
    });
    const afterPerUser = await db.mealLog.groupBy({
      by: ["userId"],
      _count: { _all: true },
      _sum: { totalKcal: true },
    });
    const globalFoodsCount = await db.foodItem.count();
    const pendingRequestsCount = await db.foodRequest.count({
      where: { status: FoodRequestStatus.PENDING },
    });
    const linkedMealsCount = await db.mealLog.count({
      where: { foodItemId: { not: null } },
    });
    const nonNullEatenAt = await db.mealLog.count({
      where: { eatenAt: { not: null } },
    });

    const summary = {
      before: {
        users: 3,
        legacyFoods: legacyFoodRows.length,
        mealLogs: beforeMealsAgg._count._all,
        totalKcal: beforeMealsAgg._sum.totalKcal ?? 0,
        perUser: beforePerUser,
      },
      migrationOutput: {
        firstRun: { foodResult, slotResult },
        secondRunIdempotency: { foodResult2, slotResult2 },
      },
      after: {
        globalFoodsCount,
        pendingRequestsCount,
        mealLogs: afterMealsAgg._count._all,
        linkedMealsCount,
        nonNullEatenAt,
        totalKcal: afterMealsAgg._sum.totalKcal ?? 0,
        perUser: afterPerUser,
      },
      checks: {
        mealCountPreserved: beforeMealsAgg._count._all === afterMealsAgg._count._all,
        totalKcalPreserved:
          (beforeMealsAgg._sum.totalKcal ?? 0) === (afterMealsAgg._sum.totalKcal ?? 0),
        noInventedTimestamps: nonNullEatenAt === 0,
        idempotentFoodMigration:
          foodResult2.globalFoodsCreated === 0 &&
          foodResult2.requestsCreated === 0 &&
          foodResult2.mealsLinked === 0,
      },
    };

    console.log(JSON.stringify(summary, null, 2));

    if (
      !summary.checks.mealCountPreserved ||
      !summary.checks.totalKcalPreserved ||
      !summary.checks.noInventedTimestamps ||
      !summary.checks.idempotentFoodMigration
    ) {
      throw new Error("Migration rehearsal verification checks failed!");
    }
  } finally {
    await db.$disconnect();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Rehearsal failed:", err);
  process.exit(1);
});
