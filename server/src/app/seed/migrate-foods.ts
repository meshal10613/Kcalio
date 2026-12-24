import type { PrismaClient } from "../../generated/prisma/client";
import { FoodRequestStatus, Role, type CookingStyle } from "../lib/nutrition";

export interface LegacyFoodRow {
  id: string;
  userId: string;
  userRole: Role;
  name: string;
  category: string;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  defaultCookingStyle: CookingStyle;
}

/**
 * Migrates legacy per-user FoodItem rows into the global catalog:
 * - Admin-owned foods become global FoodItems (merged by normalizedName).
 * - Non-admin foods become PENDING FoodRequests if not already in the catalog or pending.
 * - Existing MealLog rows are preserved intact and linked to foodItemId when matched.
 */
export async function migrateLegacyFoods(
  db: PrismaClient,
  legacyRows: LegacyFoodRow[]
): Promise<{
  globalFoodsCreated: number;
  requestsCreated: number;
  mealsLinked: number;
}> {
  let globalFoodsCreated = 0;
  let requestsCreated = 0;
  let mealsLinked = 0;

  const adminFoods = legacyRows.filter((r) => r.userRole === Role.ADMIN);
  const userFoods = legacyRows.filter((r) => r.userRole !== Role.ADMIN);

  for (const row of adminFoods) {
    const normalizedName = row.name.trim().toLowerCase();
    const existing = await db.foodItem.findUnique({
      where: { normalizedName },
      select: { id: true },
    });

    if (!existing) {
      await db.foodItem.create({
        data: {
          createdById: row.userId,
          name: row.name.trim(),
          normalizedName,
          category: row.category,
          kcalPer100g: row.kcalPer100g,
          proteinPer100g: row.proteinPer100g,
          carbsPer100g: row.carbsPer100g,
          fatPer100g: row.fatPer100g,
          defaultCookingStyle: row.defaultCookingStyle,
          isActive: true,
        },
      });
      globalFoodsCreated += 1;
    }
  }

  for (const row of userFoods) {
    const normalizedName = row.name.trim().toLowerCase();
    const inCatalog = await db.foodItem.findUnique({
      where: { normalizedName },
      select: { id: true },
    });
    if (inCatalog) continue;

    const existingPending = await db.foodRequest.findFirst({
      where: {
        requesterId: row.userId,
        normalizedName,
        status: FoodRequestStatus.PENDING,
      },
      select: { id: true },
    });
    if (existingPending) continue;

    await db.foodRequest.create({
      data: {
        requesterId: row.userId,
        name: row.name.trim(),
        normalizedName,
        category: row.category,
        suggestedKcalPer100g: row.kcalPer100g,
        suggestedProteinPer100g: row.proteinPer100g,
        suggestedCarbsPer100g: row.carbsPer100g,
        suggestedFatPer100g: row.fatPer100g,
        suggestedCookingStyle: row.defaultCookingStyle,
        status: FoodRequestStatus.PENDING,
      },
    });
    requestsCreated += 1;
  }

  // Link unlinked MealLogs to matching global FoodItems without altering historical snapshots
  const unlinkedMeals = await db.mealLog.findMany({
    where: { foodItemId: null },
    select: { id: true, foodName: true },
  });

  if (unlinkedMeals.length > 0) {
    const catalog = await db.foodItem.findMany({
      select: { id: true, normalizedName: true },
    });
    const catalogMap = new Map(catalog.map((c) => [c.normalizedName, c.id]));

    for (const meal of unlinkedMeals) {
      const matchedId = catalogMap.get(meal.foodName.trim().toLowerCase());
      if (matchedId) {
        await db.mealLog.update({
          where: { id: meal.id },
          data: { foodItemId: matchedId },
        });
        mealsLinked += 1;
      }
    }
  }

  return { globalFoodsCreated, requestsCreated, mealsLinked };
}
