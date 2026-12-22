import { cacheKeys, type CacheService } from "../../lib/cache";
import { NotFoundError } from "../../lib/errors";
import {
  calculateAge,
  calculateBmi,
  calculateBmr,
  getTodayDateKey,
  parseCalendarDate,
  toDateKey,
  type Gender,
} from "../../lib/nutrition";
import type { PrismaClient } from "../../generated/prisma/client";
import {
  METRIC_CACHE_TTL_SECONDS,
  METRIC_MESSAGES,
} from "./metrics.constant";
import type {
  BodyMetricLogDTO,
  BodyMetricsHistoryResponse,
  DeleteMetricResult,
  UpsertBodyMetricBody,
} from "./metrics.interface";

function toBodyMetricLogDTO(row: {
  id: string;
  userId: string;
  date: Date;
  weight: number;
  height: number;
  bmi: number;
  bmr: number | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}): BodyMetricLogDTO {
  return {
    id: row.id,
    userId: row.userId,
    date: toDateKey(row.date),
    weight: row.weight,
    height: row.height,
    bmi: row.bmi,
    bmr: row.bmr,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function getStartDateForRange(range: "7d" | "30d" | "90d" | "all"): Date | null {
  if (range === "all") return null;
  const days = range === "7d" ? 6 : range === "30d" ? 29 : 89;
  const today = parseCalendarDate(getTodayDateKey());
  const d = new Date(today.getTime() - days * 86_400_000);
  return new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0)
  );
}

export class MetricsService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly cache: CacheService
  ) {}

  async listHistory(
    userId: string,
    range: "7d" | "30d" | "90d" | "all" = "30d"
  ): Promise<BodyMetricsHistoryResponse> {
    const cacheKey = cacheKeys.bodyMetrics(userId, range);
    const cached = await this.cache.get<BodyMetricsHistoryResponse>(cacheKey);
    if (cached) {
      return cached;
    }

    const startDate = getStartDateForRange(range);
    const rows = await this.prisma.bodyMetricLog.findMany({
      where: {
        userId,
        ...(startDate ? { date: { gte: startDate } } : {}),
      },
      orderBy: [{ date: "asc" }],
      take: 1000,
    });

    const entries = rows.map(toBodyMetricLogDTO);
    const first = entries[0];
    const latest = entries[entries.length - 1];

    const weights = entries.map((e) => e.weight);
    const summary: BodyMetricsHistoryResponse["summary"] = {
      latestWeight: latest?.weight ?? null,
      latestHeight: latest?.height ?? null,
      weightChange:
        first && latest
          ? Number((latest.weight - first.weight).toFixed(1))
          : null,
      heightChange:
        first && latest
          ? Number((latest.height - first.height).toFixed(1))
          : null,
      latestBmi: latest?.bmi ?? null,
      latestBmr: latest?.bmr ?? null,
      minWeight: weights.length > 0 ? Math.min(...weights) : null,
      maxWeight: weights.length > 0 ? Math.max(...weights) : null,
      totalEntries: entries.length,
    };

    const result: BodyMetricsHistoryResponse = {
      range,
      entries,
      summary,
    };

    await this.cache.set(cacheKey, result, METRIC_CACHE_TTL_SECONDS);
    return result;
  }

  async upsertDailyMetric(
    userId: string,
    input: UpsertBodyMetricBody
  ): Promise<BodyMetricLogDTO> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        dateOfBirth: true,
        gender: true,
      },
    });

    const dateUtc = parseCalendarDate(input.date);
    const age = calculateAge(user?.dateOfBirth);
    const bmi = calculateBmi(input.weight, input.height) ?? 0;
    const bmr = calculateBmr({
      weightKg: input.weight,
      heightCm: input.height,
      age,
      gender: (user?.gender as Gender | null) ?? null,
    });

    const metric = await this.prisma.bodyMetricLog.upsert({
      where: {
        userId_date: {
          userId,
          date: dateUtc,
        },
      },
      update: {
        weight: input.weight,
        height: input.height,
        bmi,
        bmr,
        notes: input.notes !== undefined ? input.notes || null : undefined,
      },
      create: {
        userId,
        date: dateUtc,
        weight: input.weight,
        height: input.height,
        bmi,
        bmr,
        notes: input.notes || null,
      },
    });

    // Keep current user profile metrics synced with the newest logged day
    const latestEntry = await this.prisma.bodyMetricLog.findFirst({
      where: { userId },
      orderBy: [{ date: "desc" }],
      select: { date: true },
    });

    if (!latestEntry || dateUtc >= latestEntry.date) {
      await this.prisma.user.update({
        where: { id: userId },
        data: {
          weight: input.weight,
          height: input.height,
        },
      });
    }

    await Promise.all([
      this.cache.delByPrefix(cacheKeys.bodyMetricsPrefix(userId)),
      this.cache.del(cacheKeys.userProfile(userId)),
      this.cache.delByPrefix(cacheKeys.dashboardStatsPrefix(userId)),
    ]);

    return toBodyMetricLogDTO(metric);
  }

  async deleteMetric(userId: string, id: string): Promise<DeleteMetricResult> {
    const existing = await this.prisma.bodyMetricLog.findFirst({
      where: { id, userId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundError(METRIC_MESSAGES.NOT_FOUND);
    }

    await this.prisma.bodyMetricLog.delete({ where: { id: existing.id } });
    await this.cache.delByPrefix(cacheKeys.bodyMetricsPrefix(userId));

    return { deleted: true, id: existing.id };
  }
}
