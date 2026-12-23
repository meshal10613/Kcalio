import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import {
  CookingStyle,
  Gender,
  MealPeriod,
  PrismaClient,
  Role,
  UserStatus,
  WorkoutSplit,
} from "../generated/prisma/client";
import {
  calculateAge,
  calculateBmi,
  calculateBmr,
  calculateWorkoutCalories,
} from "../lib/nutrition";
import { DEFAULT_STARTER_EXERCISES } from "../modules/workouts/workouts.constant";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set in environment");
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const BANGLADESHI_FOOD_PRESETS: Array<{
  name: string;
  category: string;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  defaultCookingStyle: CookingStyle;
}> = [
  {
    name: "Cooked White Rice",
    category: "Grains & Rice",
    kcalPer100g: 130,
    proteinPer100g: 2.7,
    carbsPer100g: 28.2,
    fatPer100g: 0.3,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    name: "Lal Ruti (Whole Wheat Roti)",
    category: "Grains & Rice",
    kcalPer100g: 240,
    proteinPer100g: 8.0,
    carbsPer100g: 48.0,
    fatPer100g: 1.8,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    name: "Home-Cooked Paratha",
    category: "Grains & Rice",
    kcalPer100g: 325,
    proteinPer100g: 6.5,
    carbsPer100g: 44.0,
    fatPer100g: 13.5,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    name: "Kola Torkari",
    category: "Vegetables & Torkari",
    kcalPer100g: 90,
    proteinPer100g: 1.8,
    carbsPer100g: 14.0,
    fatPer100g: 3.2,
    defaultCookingStyle: CookingStyle.LIGHT_JHOL,
  },
  {
    name: "Mach Curry (Rui)",
    category: "Fish & Protein",
    kcalPer100g: 160,
    proteinPer100g: 16.0,
    carbsPer100g: 3.5,
    fatPer100g: 9.0,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    name: "Ilish Bhuna",
    category: "Fish & Protein",
    kcalPer100g: 265,
    proteinPer100g: 19.0,
    carbsPer100g: 2.5,
    fatPer100g: 20.0,
    defaultCookingStyle: CookingStyle.RICH_BHUNA,
  },
  {
    name: "Murgir Mangsho (Chicken Curry)",
    category: "Fish & Protein",
    kcalPer100g: 175,
    proteinPer100g: 18.0,
    carbsPer100g: 4.0,
    fatPer100g: 9.5,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    name: "Masoor Dal",
    category: "Dal & Legumes",
    kcalPer100g: 115,
    proteinPer100g: 7.5,
    carbsPer100g: 16.0,
    fatPer100g: 2.2,
    defaultCookingStyle: CookingStyle.LIGHT_JHOL,
  },
  {
    name: "Shak Bhaji (Spinach Stir-Fry)",
    category: "Vegetables & Torkari",
    kcalPer100g: 65,
    proteinPer100g: 3.0,
    carbsPer100g: 4.5,
    fatPer100g: 4.0,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    name: "Dim Bhaji / Omelette",
    category: "Fish & Protein",
    kcalPer100g: 155,
    proteinPer100g: 13.0,
    carbsPer100g: 1.1,
    fatPer100g: 11.0,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    name: "Aloo Bhorta",
    category: "Vegetables & Torkari",
    kcalPer100g: 135,
    proteinPer100g: 2.4,
    carbsPer100g: 20.0,
    fatPer100g: 5.0,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    name: "Begun Bhorta",
    category: "Vegetables & Torkari",
    kcalPer100g: 105,
    proteinPer100g: 1.8,
    carbsPer100g: 9.0,
    fatPer100g: 7.0,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    name: "Guava (Peyara)",
    category: "Fruits & Snacks",
    kcalPer100g: 68,
    proteinPer100g: 2.6,
    carbsPer100g: 14.3,
    fatPer100g: 1.0,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    name: "Muri & Chanachur",
    category: "Fruits & Snacks",
    kcalPer100g: 390,
    proteinPer100g: 8.5,
    carbsPer100g: 68.0,
    fatPer100g: 9.5,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    name: "Dudh Cha (Milk Tea)",
    category: "Beverages & Drinks",
    kcalPer100g: 52,
    proteinPer100g: 1.4,
    carbsPer100g: 7.5,
    fatPer100g: 1.8,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
];

function startOfUtcDay(daysOffset = 0): Date {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysOffset, 12, 0, 0)
  );
}

async function main() {
  const adminName = process.env.SEED_ADMIN_NAME?.trim() || "Kcalio Admin";
  const adminEmail =
    process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase() || "admin@kcalio.local";
  const adminDefaultPassword =
    process.env.SEED_ADMIN_PASSWORD || "KcalioAdmin@2026";
  const adminHashedPassword = await bcrypt.hash(adminDefaultPassword, 12);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      status: UserStatus.ACTIVE,
      role: Role.ADMIN,
    },
    create: {
      name: adminName,
      email: adminEmail,
      role: Role.ADMIN,
      status: UserStatus.ACTIVE,
      phoneNumber: "+8801700000000",
      dateOfBirth: new Date(Date.UTC(1998, 4, 15, 12, 0, 0)),
      height: 172,
      weight: 68,
      gender: Gender.MAN,
      avatar: "man-08",
      dailyCalorieGoal: 2200,
      account: {
        create: {
          password: adminHashedPassword,
          mustChangePassword: false,
        },
      },
    },
  });

  await prisma.account.upsert({
    where: { userId: admin.id },
    update: process.env.SEED_ADMIN_PASSWORD
      ? { password: adminHashedPassword, mustChangePassword: false }
      : {},
    create: {
      userId: admin.id,
      password: adminHashedPassword,
      mustChangePassword: false,
    },
  });

  for (const item of BANGLADESHI_FOOD_PRESETS) {
    await prisma.foodItem.upsert({
      where: {
        userId_name: {
          userId: admin.id,
          name: item.name,
        },
      },
      update: {
        category: item.category,
        kcalPer100g: item.kcalPer100g,
        proteinPer100g: item.proteinPer100g,
        carbsPer100g: item.carbsPer100g,
        fatPer100g: item.fatPer100g,
        defaultCookingStyle: item.defaultCookingStyle,
      },
      create: {
        userId: admin.id,
        ...item,
      },
    });
  }

  const existingMeals = await prisma.mealLog.count({
    where: { userId: admin.id },
  });

  if (existingMeals === 0) {
    const today = startOfUtcDay(0);
    const sampleMeals = [
      {
        date: today,
        period: MealPeriod.MORNING,
        foodName: "Lal Ruti (Whole Wheat Roti)",
        category: "Grains & Rice",
        grams: 120,
        kcalPer100g: 240,
        totalKcal: 288,
        cookingStyle: CookingStyle.STANDARD,
        notes: "2 medium home-made rotis",
      },
      {
        date: today,
        period: MealPeriod.MORNING,
        foodName: "Dim Bhaji / Omelette",
        category: "Fish & Protein",
        grams: 68,
        kcalPer100g: 155,
        totalKcal: 105,
        cookingStyle: CookingStyle.STANDARD,
        notes: "1 egg with onion & green chili",
      },
      {
        date: today,
        period: MealPeriod.MORNING,
        foodName: "Dudh Cha (Milk Tea)",
        category: "Beverages & Drinks",
        grams: 100,
        kcalPer100g: 52,
        totalKcal: 52,
        cookingStyle: CookingStyle.STANDARD,
        notes: "1 morning cup",
      },
      {
        date: today,
        period: MealPeriod.MIDDAY,
        foodName: "Cooked White Rice",
        category: "Grains & Rice",
        grams: 250,
        kcalPer100g: 130,
        totalKcal: 325,
        cookingStyle: CookingStyle.STANDARD,
        notes: "Steamed miniket rice",
      },
      {
        date: today,
        period: MealPeriod.MIDDAY,
        foodName: "Mach Curry (Rui)",
        category: "Fish & Protein",
        grams: 150,
        kcalPer100g: 160,
        totalKcal: 240,
        cookingStyle: CookingStyle.STANDARD,
        notes: "1 piece rui curry with light gravy",
      },
      {
        date: today,
        period: MealPeriod.MIDDAY,
        foodName: "Kola Torkari",
        category: "Vegetables & Torkari",
        grams: 158,
        kcalPer100g: 90,
        totalKcal: 125,
        cookingStyle: CookingStyle.LIGHT_JHOL,
        notes: "Light jhol green banana curry",
      },
      {
        date: today,
        period: MealPeriod.AFTERNOON,
        foodName: "Guava (Peyara)",
        category: "Fruits & Snacks",
        grams: 100,
        kcalPer100g: 68,
        totalKcal: 68,
        cookingStyle: CookingStyle.STANDARD,
        notes: "Fresh sliced guava",
      },
      {
        date: startOfUtcDay(-1),
        period: MealPeriod.MORNING,
        foodName: "Home-Cooked Paratha",
        category: "Grains & Rice",
        grams: 140,
        kcalPer100g: 325,
        totalKcal: 455,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-1),
        period: MealPeriod.MIDDAY,
        foodName: "Cooked White Rice",
        category: "Grains & Rice",
        grams: 260,
        kcalPer100g: 130,
        totalKcal: 338,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-1),
        period: MealPeriod.MIDDAY,
        foodName: "Ilish Bhuna",
        category: "Fish & Protein",
        grams: 150,
        kcalPer100g: 265,
        totalKcal: 485,
        cookingStyle: CookingStyle.RICH_BHUNA,
      },
      {
        date: startOfUtcDay(-1),
        period: MealPeriod.EVENING,
        foodName: "Masoor Dal",
        category: "Dal & Legumes",
        grams: 180,
        kcalPer100g: 115,
        totalKcal: 182,
        cookingStyle: CookingStyle.LIGHT_JHOL,
      },
      {
        date: startOfUtcDay(-2),
        period: MealPeriod.MORNING,
        foodName: "Lal Ruti (Whole Wheat Roti)",
        category: "Grains & Rice",
        grams: 150,
        kcalPer100g: 240,
        totalKcal: 360,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-2),
        period: MealPeriod.MIDDAY,
        foodName: "Cooked White Rice",
        category: "Grains & Rice",
        grams: 240,
        kcalPer100g: 130,
        totalKcal: 312,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-2),
        period: MealPeriod.MIDDAY,
        foodName: "Murgir Mangsho (Chicken Curry)",
        category: "Fish & Protein",
        grams: 200,
        kcalPer100g: 175,
        totalKcal: 350,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-2),
        period: MealPeriod.EVENING,
        foodName: "Cooked White Rice",
        category: "Grains & Rice",
        grams: 200,
        kcalPer100g: 130,
        totalKcal: 260,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-2),
        period: MealPeriod.EVENING,
        foodName: "Aloo Bhorta",
        category: "Vegetables & Torkari",
        grams: 150,
        kcalPer100g: 135,
        totalKcal: 203,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-3),
        period: MealPeriod.MORNING,
        foodName: "Lal Ruti (Whole Wheat Roti)",
        category: "Grains & Rice",
        grams: 140,
        kcalPer100g: 240,
        totalKcal: 336,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-3),
        period: MealPeriod.MIDDAY,
        foodName: "Cooked White Rice",
        category: "Grains & Rice",
        grams: 280,
        kcalPer100g: 130,
        totalKcal: 364,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-3),
        period: MealPeriod.MIDDAY,
        foodName: "Mach Curry (Rui)",
        category: "Fish & Protein",
        grams: 200,
        kcalPer100g: 160,
        totalKcal: 320,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-3),
        period: MealPeriod.AFTERNOON,
        foodName: "Muri & Chanachur",
        category: "Fruits & Snacks",
        grams: 75,
        kcalPer100g: 390,
        totalKcal: 293,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-3),
        period: MealPeriod.EVENING,
        foodName: "Shak Bhaji (Spinach Stir-Fry)",
        category: "Vegetables & Torkari",
        grams: 220,
        kcalPer100g: 65,
        totalKcal: 143,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-4),
        period: MealPeriod.MORNING,
        foodName: "Dim Bhaji / Omelette",
        category: "Fish & Protein",
        grams: 120,
        kcalPer100g: 155,
        totalKcal: 186,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-4),
        period: MealPeriod.MORNING,
        foodName: "Home-Cooked Paratha",
        category: "Grains & Rice",
        grams: 110,
        kcalPer100g: 325,
        totalKcal: 358,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-4),
        period: MealPeriod.MIDDAY,
        foodName: "Cooked White Rice",
        category: "Grains & Rice",
        grams: 270,
        kcalPer100g: 130,
        totalKcal: 351,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-4),
        period: MealPeriod.MIDDAY,
        foodName: "Murgir Mangsho (Chicken Curry)",
        category: "Fish & Protein",
        grams: 240,
        kcalPer100g: 175,
        totalKcal: 512,
        cookingStyle: CookingStyle.RICH_BHUNA,
      },
      {
        date: startOfUtcDay(-4),
        period: MealPeriod.EVENING,
        foodName: "Begun Bhorta",
        category: "Vegetables & Torkari",
        grams: 160,
        kcalPer100g: 105,
        totalKcal: 168,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-5),
        period: MealPeriod.MORNING,
        foodName: "Lal Ruti (Whole Wheat Roti)",
        category: "Grains & Rice",
        grams: 130,
        kcalPer100g: 240,
        totalKcal: 312,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-5),
        period: MealPeriod.MIDDAY,
        foodName: "Cooked White Rice",
        category: "Grains & Rice",
        grams: 250,
        kcalPer100g: 130,
        totalKcal: 325,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-5),
        period: MealPeriod.MIDDAY,
        foodName: "Masoor Dal",
        category: "Dal & Legumes",
        grams: 220,
        kcalPer100g: 115,
        totalKcal: 223,
        cookingStyle: CookingStyle.LIGHT_JHOL,
      },
      {
        date: startOfUtcDay(-5),
        period: MealPeriod.EVENING,
        foodName: "Mach Curry (Rui)",
        category: "Fish & Protein",
        grams: 180,
        kcalPer100g: 160,
        totalKcal: 288,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-6),
        period: MealPeriod.MORNING,
        foodName: "Lal Ruti (Whole Wheat Roti)",
        category: "Grains & Rice",
        grams: 140,
        kcalPer100g: 240,
        totalKcal: 336,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-6),
        period: MealPeriod.MIDDAY,
        foodName: "Cooked White Rice",
        category: "Grains & Rice",
        grams: 260,
        kcalPer100g: 130,
        totalKcal: 338,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-6),
        period: MealPeriod.MIDDAY,
        foodName: "Murgir Mangsho (Chicken Curry)",
        category: "Fish & Protein",
        grams: 210,
        kcalPer100g: 175,
        totalKcal: 368,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-6),
        period: MealPeriod.SNACK,
        foodName: "Guava (Peyara)",
        category: "Fruits & Snacks",
        grams: 150,
        kcalPer100g: 68,
        totalKcal: 102,
        cookingStyle: CookingStyle.STANDARD,
      },
    ];

    await prisma.mealLog.createMany({
      data: sampleMeals.map((m) => ({
        userId: admin.id,
        ...m,
      })),
    });
  }

  for (const ex of DEFAULT_STARTER_EXERCISES) {
    await prisma.workoutExercise.upsert({
      where: {
        userId_name: {
          userId: admin.id,
          name: ex.name,
        },
      },
      update: {
        split: ex.split as WorkoutSplit,
        targetMuscle: ex.targetMuscle,
        defaultSets: ex.defaultSets,
        defaultReps: ex.defaultReps,
        kcalPerSet: ex.kcalPerSet,
        animationKey: ex.animationKey,
      },
      create: {
        userId: admin.id,
        name: ex.name,
        split: ex.split as WorkoutSplit,
        targetMuscle: ex.targetMuscle,
        defaultSets: ex.defaultSets,
        defaultReps: ex.defaultReps,
        kcalPerSet: ex.kcalPerSet,
        animationKey: ex.animationKey,
      },
    });
  }

  const now = new Date();
  const startOfMetricDay = (offsetDays: number) =>
    new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + offsetDays,
        12,
        0,
        0
      )
    );

  const existingMetrics = await prisma.bodyMetricLog.count({
    where: { userId: admin.id },
  });

  if (existingMetrics === 0) {
    const adminAge = calculateAge(admin.dateOfBirth);
    const weightTrajectory = [69.4, 69.1, 68.9, 68.6, 68.4, 68.2, 68.0];
    await prisma.bodyMetricLog.createMany({
      data: weightTrajectory.map((weightVal, idx) => {
        const offset = idx - (weightTrajectory.length - 1);
        const heightVal = 172;
        return {
          userId: admin.id,
          date: startOfMetricDay(offset),
          weight: weightVal,
          height: heightVal,
          bmi: calculateBmi(weightVal, heightVal) ?? 23.0,
          bmr: calculateBmr({
            weightKg: weightVal,
            heightCm: heightVal,
            age: adminAge,
            gender: Gender.MAN,
          }),
          notes: offset === 0 ? "Morning weigh-in synced with goal" : null,
        };
      }),
    });
  }

  const existingWorkouts = await prisma.dailyWorkoutLog.count({
    where: { userId: admin.id },
  });

  if (existingWorkouts === 0) {
    const sampleWorkouts = [
      {
        date: startOfMetricDay(0),
        split: WorkoutSplit.CHEST_DAY,
        exerciseName: "Standard Push-Ups",
        targetMuscle: "Chest, Front Delts & Triceps",
        sets: 4,
        reps: 15,
        kcalPerSet: 16,
        caloriesBurned: calculateWorkoutCalories(4, 15, 16),
        completed: true,
        completedAt: startOfMetricDay(0),
        animationKey: "pushup",
      },
      {
        date: startOfMetricDay(0),
        split: WorkoutSplit.CHEST_DAY,
        exerciseName: "Incline Dumbbell Press",
        targetMuscle: "Upper Chest & Shoulders",
        sets: 4,
        reps: 12,
        kcalPerSet: 22,
        caloriesBurned: calculateWorkoutCalories(4, 12, 22),
        completed: true,
        completedAt: startOfMetricDay(0),
        animationKey: "press",
      },
      {
        date: startOfMetricDay(0),
        split: WorkoutSplit.CORE_ABS,
        exerciseName: "Forearm Core Plank Hold",
        targetMuscle: "Transverse Abs & Lower Back",
        sets: 3,
        reps: 45,
        kcalPerSet: 14,
        caloriesBurned: calculateWorkoutCalories(3, 45, 14),
        completed: false,
        completedAt: null,
        animationKey: "plank",
      },
      {
        date: startOfMetricDay(-1),
        split: WorkoutSplit.LEG_DAY,
        exerciseName: "Bodyweight & Barbell Squats",
        targetMuscle: "Quads, Glutes & Hamstrings",
        sets: 4,
        reps: 12,
        kcalPerSet: 28,
        caloriesBurned: calculateWorkoutCalories(4, 12, 28),
        completed: true,
        completedAt: startOfMetricDay(-1),
        animationKey: "squat",
      },
    ];

    await prisma.dailyWorkoutLog.createMany({
      data: sampleWorkouts.map((w) => ({
        userId: admin.id,
        ...w,
      })),
    });
  }

  console.log(
    `Seeded admin (${admin.email}) and ${BANGLADESHI_FOOD_PRESETS.length} Bangladeshi food presets.`
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
