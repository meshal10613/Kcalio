import type { PrismaClient } from "../../generated/prisma/client";
import {
  LEGACY_MEAL_PERIOD_MAP,
  MealPeriod,
  type MealSlotKey,
} from "../lib/nutrition";

export interface LegacyMealPeriodRow {
  id: string;
  period: string;
  totalKcal: number;
}

export function mapLegacyMealPeriod(oldPeriod: string): MealSlotKey {
  return LEGACY_MEAL_PERIOD_MAP[oldPeriod] ?? MealPeriod.LUNCH;
}

/**
 * Migrates legacy 5-period MealLog rows to the 8-slot model without inventing eatenAt
 * timestamps or modifying historical calorie totals.
 */
export async function migrateLegacyMealPeriods(
  db: PrismaClient,
  legacyRows: LegacyMealPeriodRow[]
): Promise<{ updatedCount: number }> {
  let updatedCount = 0;

  for (const row of legacyRows) {
    const mapped = LEGACY_MEAL_PERIOD_MAP[row.period];
    if (!mapped) continue;

    await db.mealLog.update({
      where: { id: row.id },
      data: {
        period: mapped,
        eatenAt: null,
      },
    });
    updatedCount += 1;
  }

  return { updatedCount };
}
