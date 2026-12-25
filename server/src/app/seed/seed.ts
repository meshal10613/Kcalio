import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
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
  WorkoutEnvironment,
  WorkoutMeasureType,
  WorkoutSplit,
} from "../../generated/prisma/client";
import {
  calculateAge,
  calculateBmi,
  calculateBmr,
  calculateWorkoutCalories,
} from "../lib/nutrition";
import { fetchWorkoutCatalogFromGithub } from "../lib/workout-github";
import { DEFAULT_STARTER_EXERCISES } from "../modules/workouts/workouts.constant";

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
    name: "সাদা ভাত (Cooked White Rice)",
    category: "Grains & Rice",
    kcalPer100g: 130,
    proteinPer100g: 2.7,
    carbsPer100g: 28.2,
    fatPer100g: 0.3,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    name: "লাল রুটি (Whole Wheat Roti)",
    category: "Grains & Rice",
    kcalPer100g: 240,
    proteinPer100g: 8.0,
    carbsPer100g: 48.0,
    fatPer100g: 1.8,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    name: "ঘরের পরোটা (Home-Cooked Paratha)",
    category: "Grains & Rice",
    kcalPer100g: 325,
    proteinPer100g: 6.5,
    carbsPer100g: 44.0,
    fatPer100g: 13.5,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    name: "কাঁচকলা তরকারি (Kola Torkari)",
    category: "Vegetables & Torkari",
    kcalPer100g: 90,
    proteinPer100g: 1.8,
    carbsPer100g: 14.0,
    fatPer100g: 3.2,
    defaultCookingStyle: CookingStyle.LIGHT_JHOL,
  },
  {
    name: "রুই মাছের ঝোল (Rui Fish Curry)",
    category: "Fish & Protein",
    kcalPer100g: 160,
    proteinPer100g: 16.0,
    carbsPer100g: 3.5,
    fatPer100g: 9.0,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    name: "ইলিশ ভুনা (Ilish Bhuna)",
    category: "Fish & Protein",
    kcalPer100g: 265,
    proteinPer100g: 19.0,
    carbsPer100g: 2.5,
    fatPer100g: 20.0,
    defaultCookingStyle: CookingStyle.RICH_BHUNA,
  },
  {
    name: "মুরগির মাংস (Chicken Curry)",
    category: "Fish & Protein",
    kcalPer100g: 175,
    proteinPer100g: 18.0,
    carbsPer100g: 4.0,
    fatPer100g: 9.5,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    name: "মসুর ডাল (Masoor Dal)",
    category: "Dal & Legumes",
    kcalPer100g: 115,
    proteinPer100g: 7.5,
    carbsPer100g: 16.0,
    fatPer100g: 2.2,
    defaultCookingStyle: CookingStyle.LIGHT_JHOL,
  },
  {
    name: "শাক ভাজি (Spinach Stir-Fry)",
    category: "Vegetables & Torkari",
    kcalPer100g: 65,
    proteinPer100g: 3.0,
    carbsPer100g: 4.5,
    fatPer100g: 4.0,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    name: "ডিম ভাজি (Omelette)",
    category: "Fish & Protein",
    kcalPer100g: 155,
    proteinPer100g: 13.0,
    carbsPer100g: 1.1,
    fatPer100g: 11.0,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    name: "আলু ভর্তা (Aloo Bhorta)",
    category: "Vegetables & Torkari",
    kcalPer100g: 135,
    proteinPer100g: 2.4,
    carbsPer100g: 20.0,
    fatPer100g: 5.0,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    name: "বেগুন ভর্তা (Begun Bhorta)",
    category: "Vegetables & Torkari",
    kcalPer100g: 105,
    proteinPer100g: 1.8,
    carbsPer100g: 9.0,
    fatPer100g: 7.0,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    name: "পেয়ারা (Guava)",
    category: "Fruits & Snacks",
    kcalPer100g: 68,
    proteinPer100g: 2.6,
    carbsPer100g: 14.3,
    fatPer100g: 1.0,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    name: "মুড়ি ও চানাচুর (Muri & Chanachur)",
    category: "Fruits & Snacks",
    kcalPer100g: 390,
    proteinPer100g: 8.5,
    carbsPer100g: 68.0,
    fatPer100g: 9.5,
    defaultCookingStyle: CookingStyle.STANDARD,
  },
  {
    name: "দুধ চা (Milk Tea)",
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

export interface SeedAdminOptions {
  name?: string;
  email?: string;
  password?: string;
  nodeEnv?: string;
}

export async function seedAdminUser(
  db: PrismaClient,
  options: SeedAdminOptions = {}
) {
  const nodeEnv = options.nodeEnv ?? process.env.NODE_ENV ?? "development";
  const adminName =
    options.name?.trim() ||
    process.env.SEED_ADMIN_NAME?.trim() ||
    "Kcalio Admin";
  const adminEmail =
    options.email?.trim().toLowerCase() ||
    process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase() ||
    "admin@kcalio.local";
  const rawPassword = (
    options.password ??
    process.env.SEED_ADMIN_PASSWORD ??
    ""
  ).trim();

  if (nodeEnv === "production") {
    if (!rawPassword || rawPassword === "KcalioAdmin@2026" || rawPassword.length < 8) {
      throw new Error(
        "SEED_ADMIN_PASSWORD must be set to a strong non-default password (at least 8 characters) in production."
      );
    }
  }

  const adminInitialPassword = rawPassword || "KcalioAdmin@2026";
  const adminHashedPassword = await bcrypt.hash(adminInitialPassword, 12);

  const admin = await db.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      username: "Kcalio",
      status: UserStatus.ACTIVE,
      role: Role.ADMIN,
      isProfilePublic: false,
      avatar: null,
    },
    create: {
      name: adminName,
      username: "Kcalio",
      email: adminEmail,
      role: Role.ADMIN,
      status: UserStatus.ACTIVE,
      isProfilePublic: false,
      phoneNumber: "+8801700000000",
      avatar: null,
      account: {
        create: {
          password: adminHashedPassword,
          mustChangePassword: false,
        },
      },
    },
  });

  await db.account.upsert({
    where: { userId: admin.id },
    update: {},
    create: {
      userId: admin.id,
      password: adminHashedPassword,
      mustChangePassword: false,
    },
  });

  return admin;
}

const DEFAULT_FOOD_CATEGORIES = [
  { name: "Grains & Rice", slug: "grains-rice", description: "Rice, roti, oats, and traditional staples", sortOrder: 1 },
  { name: "Fish & Protein", slug: "fish-protein", description: "Freshwater fish, poultry, eggs, and lean meats", sortOrder: 2 },
  { name: "Dal & Legumes", slug: "dal-legumes", description: "Lentils, chickpeas, and plant protein bowls", sortOrder: 3 },
  { name: "Vegetables & Torkari", slug: "vegetables-torkari", description: "Leafy greens, bhorta, bhaji, and vegetable curries", sortOrder: 4 },
  { name: "Beverages & Drinks", slug: "beverages-drinks", description: "Tea, milk, lassi, and hydrating drinks", sortOrder: 5 },
  { name: "Fruits & Snacks", slug: "fruits-snacks", description: "Seasonal fruits and light everyday snacks", sortOrder: 6 },
  { name: "Home-Cooked Meals", slug: "home-cooked-meals", description: "Balanced homemade dishes and mixed platters", sortOrder: 7 },
];

export async function seedFoodPresets(
  prisma: PrismaClient,
  adminId: string
): Promise<void> {
  const categoryIdByNormalized = new Map<string, string>();
  if (typeof prisma.foodCategory?.findUnique === "function") {
    for (const cat of DEFAULT_FOOD_CATEGORIES) {
      const normalizedName = cat.name.trim().toLowerCase();
      const existingCat = await prisma.foodCategory.findUnique({
        where: { normalizedName },
        select: { id: true },
      });
      if (existingCat) {
        categoryIdByNormalized.set(normalizedName, existingCat.id);
      } else {
        const createdCat = await prisma.foodCategory.create({
          data: {
            name: cat.name,
            normalizedName,
            slug: cat.slug,
            description: cat.description,
            sortOrder: cat.sortOrder,
            isActive: true,
          },
          select: { id: true },
        });
        categoryIdByNormalized.set(normalizedName, createdCat.id);
      }
    }
  }

  const LEGACY_FOOD_NORMALIZED_BY_NEW: Record<string, string> = {
    "সাদা ভাত (cooked white rice)": "cooked white rice",
    "লাল রুটি (whole wheat roti)": "lal ruti (whole wheat roti)",
    "ঘরের পরোটা (home-cooked paratha)": "home-cooked paratha",
    "কাঁচকলা তরকারি (kola torkari)": "kola torkari",
    "রুই মাছের ঝোল (rui fish curry)": "mach curry (rui)",
    "ইলিশ ভুনা (ilish bhuna)": "ilish bhuna",
    "মুরগির মাংস (chicken curry)": "murgir mangsho (chicken curry)",
    "মসুর ডাল (masoor dal)": "masoor dal",
    "শাক ভাজি (spinach stir-fry)": "shak bhaji (spinach stir-fry)",
    "ডিম ভাজি (omelette)": "dim bhaji / omelette",
    "আলু ভর্তা (aloo bhorta)": "aloo bhorta",
    "বেগুন ভর্তা (begun bhorta)": "begun bhorta",
    "পেয়ারা (guava)": "guava (peyara)",
    "মুড়ি ও চানাচুর (muri & chanachur)": "muri & chanachur",
    "দুধ চা (milk tea)": "dudh cha (milk tea)",
  };

  for (const item of BANGLADESHI_FOOD_PRESETS) {
    const normalizedName = item.name.trim().toLowerCase();
    const categoryId = categoryIdByNormalized.get(item.category.trim().toLowerCase()) ?? null;
    const existing = await prisma.foodItem.findUnique({
      where: { normalizedName },
      select: { id: true, categoryId: true },
    });
    if (existing) {
      if (!existing.categoryId && categoryId) {
        await prisma.foodItem.update({
          where: { id: existing.id },
          data: { categoryId },
        });
      }
      continue;
    }

    const legacyNormalized = LEGACY_FOOD_NORMALIZED_BY_NEW[normalizedName];
    const legacyExisting = legacyNormalized
      ? await prisma.foodItem.findUnique({
          where: { normalizedName: legacyNormalized },
          select: { id: true, categoryId: true },
        })
      : null;

    if (legacyExisting) {
      await prisma.foodItem.update({
        where: { id: legacyExisting.id },
        data: {
          name: item.name,
          normalizedName,
          category: item.category,
          ...(categoryId ? { categoryId } : {}),
        },
      });
    } else {
      await prisma.foodItem.create({
        data: {
          createdById: adminId,
          normalizedName,
          categoryId,
          isActive: true,
          ...item,
        },
      });
    }
  }
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set in environment");
  }

  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    const admin = await seedAdminUser(prisma);
    await seedFoodPresets(prisma, admin.id);

  const existingMeals = await prisma.mealLog.count({
    where: { userId: admin.id },
  });

  if (existingMeals === 0) {
    const today = startOfUtcDay(0);
    const sampleMeals = [
      {
        date: today,
        period: MealPeriod.BREAKFAST,
        foodName: "লাল রুটি (Whole Wheat Roti)",
        category: "Grains & Rice",
        grams: 120,
        kcalPer100g: 240,
        totalKcal: 288,
        cookingStyle: CookingStyle.STANDARD,
        notes: "2 medium home-made rotis",
      },
      {
        date: today,
        period: MealPeriod.BREAKFAST,
        foodName: "ডিম ভাজি (Omelette)",
        category: "Fish & Protein",
        grams: 68,
        kcalPer100g: 155,
        totalKcal: 105,
        cookingStyle: CookingStyle.STANDARD,
        notes: "1 egg with onion & green chili",
      },
      {
        date: today,
        period: MealPeriod.BREAKFAST,
        foodName: "দুধ চা (Milk Tea)",
        category: "Beverages & Drinks",
        grams: 100,
        kcalPer100g: 52,
        totalKcal: 52,
        cookingStyle: CookingStyle.STANDARD,
        notes: "1 morning cup",
      },
      {
        date: today,
        period: MealPeriod.LUNCH,
        foodName: "সাদা ভাত (Cooked White Rice)",
        category: "Grains & Rice",
        grams: 250,
        kcalPer100g: 130,
        totalKcal: 325,
        cookingStyle: CookingStyle.STANDARD,
        notes: "Steamed miniket rice",
      },
      {
        date: today,
        period: MealPeriod.LUNCH,
        foodName: "রুই মাছের ঝোল (Rui Fish Curry)",
        category: "Fish & Protein",
        grams: 150,
        kcalPer100g: 160,
        totalKcal: 240,
        cookingStyle: CookingStyle.STANDARD,
        notes: "1 piece rui curry with light gravy",
      },
      {
        date: today,
        period: MealPeriod.LUNCH,
        foodName: "কাঁচকলা তরকারি (Kola Torkari)",
        category: "Vegetables & Torkari",
        grams: 158,
        kcalPer100g: 90,
        totalKcal: 125,
        cookingStyle: CookingStyle.LIGHT_JHOL,
        notes: "Light jhol green banana curry",
      },
      {
        date: today,
        period: MealPeriod.AFTERNOON_SNACK,
        foodName: "পেয়ারা (Guava)",
        category: "Fruits & Snacks",
        grams: 100,
        kcalPer100g: 68,
        totalKcal: 68,
        cookingStyle: CookingStyle.STANDARD,
        notes: "Fresh sliced guava",
      },
      {
        date: startOfUtcDay(-1),
        period: MealPeriod.BREAKFAST,
        foodName: "ঘরের পরোটা (Home-Cooked Paratha)",
        category: "Grains & Rice",
        grams: 140,
        kcalPer100g: 325,
        totalKcal: 455,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-1),
        period: MealPeriod.LUNCH,
        foodName: "সাদা ভাত (Cooked White Rice)",
        category: "Grains & Rice",
        grams: 260,
        kcalPer100g: 130,
        totalKcal: 338,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-1),
        period: MealPeriod.LUNCH,
        foodName: "ইলিশ ভুনা (Ilish Bhuna)",
        category: "Fish & Protein",
        grams: 150,
        kcalPer100g: 265,
        totalKcal: 485,
        cookingStyle: CookingStyle.RICH_BHUNA,
      },
      {
        date: startOfUtcDay(-1),
        period: MealPeriod.DINNER,
        foodName: "মসুর ডাল (Masoor Dal)",
        category: "Dal & Legumes",
        grams: 180,
        kcalPer100g: 115,
        totalKcal: 182,
        cookingStyle: CookingStyle.LIGHT_JHOL,
      },
      {
        date: startOfUtcDay(-2),
        period: MealPeriod.BREAKFAST,
        foodName: "লাল রুটি (Whole Wheat Roti)",
        category: "Grains & Rice",
        grams: 150,
        kcalPer100g: 240,
        totalKcal: 360,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-2),
        period: MealPeriod.LUNCH,
        foodName: "সাদা ভাত (Cooked White Rice)",
        category: "Grains & Rice",
        grams: 240,
        kcalPer100g: 130,
        totalKcal: 312,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-2),
        period: MealPeriod.LUNCH,
        foodName: "মুরগির মাংস (Chicken Curry)",
        category: "Fish & Protein",
        grams: 200,
        kcalPer100g: 175,
        totalKcal: 350,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-2),
        period: MealPeriod.DINNER,
        foodName: "সাদা ভাত (Cooked White Rice)",
        category: "Grains & Rice",
        grams: 200,
        kcalPer100g: 130,
        totalKcal: 260,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-2),
        period: MealPeriod.DINNER,
        foodName: "আলু ভর্তা (Aloo Bhorta)",
        category: "Vegetables & Torkari",
        grams: 150,
        kcalPer100g: 135,
        totalKcal: 203,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-3),
        period: MealPeriod.BREAKFAST,
        foodName: "লাল রুটি (Whole Wheat Roti)",
        category: "Grains & Rice",
        grams: 140,
        kcalPer100g: 240,
        totalKcal: 336,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-3),
        period: MealPeriod.LUNCH,
        foodName: "সাদা ভাত (Cooked White Rice)",
        category: "Grains & Rice",
        grams: 280,
        kcalPer100g: 130,
        totalKcal: 364,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-3),
        period: MealPeriod.LUNCH,
        foodName: "রুই মাছের ঝোল (Rui Fish Curry)",
        category: "Fish & Protein",
        grams: 200,
        kcalPer100g: 160,
        totalKcal: 320,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-3),
        period: MealPeriod.AFTERNOON_SNACK,
        foodName: "মুড়ি ও চানাচুর (Muri & Chanachur)",
        category: "Fruits & Snacks",
        grams: 75,
        kcalPer100g: 390,
        totalKcal: 293,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-3),
        period: MealPeriod.DINNER,
        foodName: "শাক ভাজি (Spinach Stir-Fry)",
        category: "Vegetables & Torkari",
        grams: 220,
        kcalPer100g: 65,
        totalKcal: 143,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-4),
        period: MealPeriod.BREAKFAST,
        foodName: "ডিম ভাজি (Omelette)",
        category: "Fish & Protein",
        grams: 120,
        kcalPer100g: 155,
        totalKcal: 186,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-4),
        period: MealPeriod.BREAKFAST,
        foodName: "ঘরের পরোটা (Home-Cooked Paratha)",
        category: "Grains & Rice",
        grams: 110,
        kcalPer100g: 325,
        totalKcal: 358,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-4),
        period: MealPeriod.LUNCH,
        foodName: "সাদা ভাত (Cooked White Rice)",
        category: "Grains & Rice",
        grams: 270,
        kcalPer100g: 130,
        totalKcal: 351,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-4),
        period: MealPeriod.LUNCH,
        foodName: "মুরগির মাংস (Chicken Curry)",
        category: "Fish & Protein",
        grams: 240,
        kcalPer100g: 175,
        totalKcal: 512,
        cookingStyle: CookingStyle.RICH_BHUNA,
      },
      {
        date: startOfUtcDay(-4),
        period: MealPeriod.DINNER,
        foodName: "বেগুন ভর্তা (Begun Bhorta)",
        category: "Vegetables & Torkari",
        grams: 160,
        kcalPer100g: 105,
        totalKcal: 168,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-5),
        period: MealPeriod.BREAKFAST,
        foodName: "লাল রুটি (Whole Wheat Roti)",
        category: "Grains & Rice",
        grams: 130,
        kcalPer100g: 240,
        totalKcal: 312,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-5),
        period: MealPeriod.LUNCH,
        foodName: "সাদা ভাত (Cooked White Rice)",
        category: "Grains & Rice",
        grams: 250,
        kcalPer100g: 130,
        totalKcal: 325,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-5),
        period: MealPeriod.LUNCH,
        foodName: "মসুর ডাল (Masoor Dal)",
        category: "Dal & Legumes",
        grams: 220,
        kcalPer100g: 115,
        totalKcal: 223,
        cookingStyle: CookingStyle.LIGHT_JHOL,
      },
      {
        date: startOfUtcDay(-5),
        period: MealPeriod.DINNER,
        foodName: "রুই মাছের ঝোল (Rui Fish Curry)",
        category: "Fish & Protein",
        grams: 180,
        kcalPer100g: 160,
        totalKcal: 288,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-6),
        period: MealPeriod.BREAKFAST,
        foodName: "লাল রুটি (Whole Wheat Roti)",
        category: "Grains & Rice",
        grams: 140,
        kcalPer100g: 240,
        totalKcal: 336,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-6),
        period: MealPeriod.LUNCH,
        foodName: "সাদা ভাত (Cooked White Rice)",
        category: "Grains & Rice",
        grams: 260,
        kcalPer100g: 130,
        totalKcal: 338,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-6),
        period: MealPeriod.LUNCH,
        foodName: "মুরগির মাংস (Chicken Curry)",
        category: "Fish & Protein",
        grams: 210,
        kcalPer100g: 175,
        totalKcal: 368,
        cookingStyle: CookingStyle.STANDARD,
      },
      {
        date: startOfUtcDay(-6),
        period: MealPeriod.SUPPER,
        foodName: "পেয়ারা (Guava)",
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

  // Seed shared Exercise catalog directly from GitHub repo (linked raw URLs, no local downloads)
  let githubSyncedCount = 0;
  try {
    const githubExercises = await fetchWorkoutCatalogFromGithub();
    for (const item of githubExercises) {
      await prisma.exercise.upsert({
        where: { slug: item.slug },
        update: {
          name: item.name,
          environment: item.environment,
          split: item.split,
          muscles: item.muscles,
          equipment: item.equipment,
          level: item.level,
          measureType: item.measureType,
          defaultSets: item.defaultSets,
          defaultReps: item.defaultReps,
          defaultDurationSeconds: item.defaultDurationSeconds,
          kcalPerSet: item.kcalPerSet,
          cues: item.cues,
          animationKey: item.animationKey,
          videoPath: item.videoPath,
          posterPath: item.posterPath,
          isActive: true,
        },
        create: {
          ...item,
          isActive: true,
        },
      });
      githubSyncedCount += 1;
    }
    console.log(`Synced ${githubSyncedCount} categorized exercises from GitHub.`);
  } catch (err) {
    console.warn(
      "Could not reach GitHub workout catalog; falling back to local manifest:",
      err instanceof Error ? err.message : String(err)
    );
    const homeExercisesPath = path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      "home-exercises.v2.2.0.json"
    );
    if (fs.existsSync(homeExercisesPath)) {
      const homeItems = JSON.parse(
        fs.readFileSync(homeExercisesPath, "utf8").replace(/^\uFEFF/, "")
      ) as Array<{
        slug: string;
        name: string;
        environment: WorkoutEnvironment;
        split: WorkoutSplit;
        muscles: string;
        equipment: string;
        level: string;
        measureType: WorkoutMeasureType;
        defaultSets: number;
        defaultReps: number;
        defaultDurationSeconds: number | null;
        kcalPerSet: number;
        cues: string[];
        animationKey: string;
        videoPath: string;
        posterPath: string;
      }>;

      for (const item of homeItems) {
        await prisma.exercise.upsert({
          where: { slug: item.slug },
          update: { ...item, isActive: true },
          create: { ...item, isActive: true },
        });
      }
    }
  }

  // Seed SVG-fallback HOME & GYM starter exercises into shared catalog
  for (const ex of DEFAULT_STARTER_EXERCISES) {
    const slug = ex.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    await prisma.exercise.upsert({
      where: { slug },
      update: {
        environment: ex.environment,
        split: ex.split as WorkoutSplit,
        muscles: ex.targetMuscle,
        equipment:
          ex.environment === WorkoutEnvironment.GYM
            ? "dumbbell/barbell"
            : "bodyweight",
        measureType:
          "measureType" in ex ? ex.measureType : WorkoutMeasureType.REPS,
        defaultSets: ex.defaultSets,
        defaultReps: ex.defaultReps,
        defaultDurationSeconds:
          "defaultDurationSeconds" in ex ? ex.defaultDurationSeconds : null,
        kcalPerSet: ex.kcalPerSet,
        animationKey: ex.animationKey,
      },
      create: {
        slug,
        name: ex.name,
        environment: ex.environment,
        split: ex.split as WorkoutSplit,
        muscles: ex.targetMuscle,
        equipment:
          ex.environment === WorkoutEnvironment.GYM
            ? "dumbbell/barbell"
            : "bodyweight",
        level: "beginner",
        measureType:
          "measureType" in ex ? ex.measureType : WorkoutMeasureType.REPS,
        defaultSets: ex.defaultSets,
        defaultReps: ex.defaultReps,
        defaultDurationSeconds:
          "defaultDurationSeconds" in ex ? ex.defaultDurationSeconds : null,
        kcalPerSet: ex.kcalPerSet,
        cues: [],
        animationKey: ex.animationKey,
        videoPath: null,
        posterPath: null,
        isActive: true,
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
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

const isMainModule =
  typeof process.argv[1] === "string" &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  main().catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
}
