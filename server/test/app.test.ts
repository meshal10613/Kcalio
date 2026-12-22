import bcrypt from "bcryptjs";
import { describe, expect, it, vi } from "vitest";
import { buildApp } from "../src/app";
import type { PrismaClient } from "../src/app/generated/prisma/client";
import { InMemoryCacheService } from "../src/app/lib/redis";
import { signRefreshToken } from "../src/app/lib/tokens";

function createMockPrisma() {
  const password = bcrypt.hashSync("SecretPass123!", 10);
  const accountRecord = {
    id: "acc_1",
    userId: "user_1",
    password,
    mustChangePassword: false,
    otp: "secret_otp_hash",
    otpExpiresIn: new Date("2026-12-30T00:00:00.000Z"),
    resetToken: "secret_reset_hash",
    resetTokenExpiry: new Date("2026-12-30T00:00:00.000Z"),
    createdAt: new Date("2026-12-01T00:00:00.000Z"),
    updatedAt: new Date("2026-12-01T00:00:00.000Z"),
  };

  const userRecord = {
    id: "user_1",
    name: "Personal Tracker",
    email: "user@kcalio.local",
    role: "USER",
    avatarUrl: "/avatars/man-06.svg",
    phoneNumber: "+8801700000000",
    dateOfBirth: new Date("1998-05-15T12:00:00.000Z"),
    height: 172,
    weight: 68,
    gender: "MAN",
    dailyCalorieGoal: 2000,
    createdAt: new Date("2026-12-01T00:00:00.000Z"),
    updatedAt: new Date("2026-12-01T00:00:00.000Z"),
  };

  const sessions = new Map<
    string,
    {
      id: string;
      tokenHash: string;
      userId: string;
      expiresAt: Date;
      revokedAt: Date | null;
      userAgent: string | null;
      createdAt: Date;
    }
  >();

  const mockPrisma = {
    user: {
      findUnique: vi.fn(async ({ where }: { where: { id?: string; email?: string } }) => {
        if ((where.email && where.email === userRecord.email) || (where.id && where.id === userRecord.id)) {
          return {
            ...userRecord,
            account: { ...accountRecord },
          };
        }
        return null;
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        if (where.id !== userRecord.id) return null;
        Object.assign(userRecord, {
          ...(data.name !== undefined ? { name: data.name } : {}),
          ...(data.dailyCalorieGoal !== undefined ? { dailyCalorieGoal: data.dailyCalorieGoal } : {}),
          ...(data.avatarUrl !== undefined ? { avatarUrl: data.avatarUrl } : {}),
          ...(data.phoneNumber !== undefined ? { phoneNumber: data.phoneNumber } : {}),
          ...(data.dateOfBirth !== undefined ? { dateOfBirth: data.dateOfBirth } : {}),
          ...(data.height !== undefined ? { height: data.height } : {}),
          ...(data.weight !== undefined ? { weight: data.weight } : {}),
          ...(data.gender !== undefined ? { gender: data.gender } : {}),
          updatedAt: new Date(),
        });
        return {
          ...userRecord,
          account: { mustChangePassword: accountRecord.mustChangePassword },
        };
      }),
    },
    account: {
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        Object.assign(accountRecord, data);
        return { ...accountRecord };
      }),
      findFirst: vi.fn(async () => null),
    },
    session: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const row = {
          id: String(data.id),
          tokenHash: String(data.tokenHash),
          userId: String(data.userId),
          expiresAt: data.expiresAt as Date,
          revokedAt: null,
          userAgent: (data.userAgent as string | null) ?? null,
          createdAt: new Date(),
        };
        sessions.set(row.id, row);
        return row;
      }),
      findFirst: vi.fn(
        async ({ where }: { where: { id: string; tokenHash: string; userId: string } }) => {
          const row = sessions.get(where.id);
          if (!row || row.tokenHash !== where.tokenHash || row.userId !== where.userId) {
            return null;
          }
          return {
            ...row,
            user: {
              ...userRecord,
              account: { mustChangePassword: accountRecord.mustChangePassword },
            },
          };
        }
      ),
      update: vi.fn(
        async ({ where, data }: { where: { id: string }; data: { revokedAt: Date } }) => {
          const row = sessions.get(where.id);
          if (row) {
            row.revokedAt = data.revokedAt;
          }
          return row;
        }
      ),
      updateMany: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { tokenHash?: string; userId?: string };
          data: { revokedAt: Date };
        }) => {
          let count = 0;
          for (const row of sessions.values()) {
            if (
              (!where.tokenHash || row.tokenHash === where.tokenHash) &&
              (!where.userId || row.userId === where.userId) &&
              row.revokedAt === null
            ) {
              row.revokedAt = data.revokedAt;
              count += 1;
            }
          }
          return { count };
        }
      ),
    },
    foodItem: {
      findMany: vi.fn(async () => []),
      findFirst: vi.fn(async () => null),
    },
    mealLog: {
      findMany: vi.fn(async () => []),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        id: "meal_1",
        userId: String(data.userId),
        date: data.date as Date,
        period: String(data.period),
        foodName: String(data.foodName),
        category: String(data.category),
        grams: Number(data.grams),
        kcalPer100g: Number(data.kcalPer100g),
        totalKcal: Number(data.totalKcal),
        cookingStyle: String(data.cookingStyle),
        notes: (data.notes as string | null) ?? null,
        createdAt: new Date("2026-12-22T12:00:00.000Z"),
        updatedAt: new Date("2026-12-22T12:00:00.000Z"),
      })),
    },
  };

  return mockPrisma as unknown as PrismaClient;
}

describe("Fastify API integration", () => {
  it("reports healthy status when PostgreSQL and Redis pings succeed", async () => {
    const cache = new InMemoryCacheService();
    const { app } = await buildApp({
      prisma: createMockPrisma(),
      cache,
      pingPostgres: async () => ({ ok: true, latencyMs: 1 }),
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    const res = await app.inject({ method: "GET", url: "/api/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({
      status: "ok",
      service: "kcalio-server",
      dependencies: {
        postgres: { ok: true },
        redis: { ok: true },
      },
    });

    await app.close();
  });

  it("blocks unauthenticated requests and rejects refresh tokens used as access tokens", async () => {
    const cache = new InMemoryCacheService();
    const { app } = await buildApp({
      prisma: createMockPrisma(),
      cache,
      pingPostgres: async () => ({ ok: true, latencyMs: 1 }),
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    const profileRes = await app.inject({ method: "GET", url: "/api/users/profile" });
    expect(profileRes.statusCode).toBe(401);

    const { token: refreshToken } = await signRefreshToken({
      sub: "user_1",
      tokenId: "fake_id",
    });
    const confusedRes = await app.inject({
      method: "GET",
      url: "/api/users/profile",
      cookies: { access_token: refreshToken },
    });
    expect(confusedRes.statusCode).toBe(401);

    await app.close();
  });

  it("signs in, exposes user profile with calculated age without leaking Account secrets, rotates session, and revokes on logout", async () => {
    const cache = new InMemoryCacheService();
    const { app } = await buildApp({
      prisma: createMockPrisma(),
      cache,
      pingPostgres: async () => ({ ok: true, latencyMs: 1 }),
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    const loginRes = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: {
        email: "user@kcalio.local",
        password: "SecretPass123!",
      },
    });

    expect(loginRes.statusCode).toBe(200);
    const loginBody = loginRes.json();
    expect(loginBody).toMatchObject({
      authenticated: true,
      user: {
        email: "user@kcalio.local",
        gender: "MAN",
        height: 172,
        weight: 68,
        avatarUrl: "/avatars/man-06.svg",
      },
    });
    expect(typeof loginBody.user.age).toBe("number");
    expect(loginBody.user.account).toBeUndefined();
    expect(loginBody.user.password).toBeUndefined();
    expect(loginBody.user.otp).toBeUndefined();
    expect(loginBody.user.resetToken).toBeUndefined();

    const cookies = loginRes.cookies;
    const accessCookie = cookies.find((c) => c.name === "access_token")?.value;
    const refreshCookie = cookies.find((c) => c.name === "refresh_token")?.value;
    expect(accessCookie).toBeTruthy();
    expect(refreshCookie).toBeTruthy();

    const profileRes = await app.inject({
      method: "GET",
      url: "/api/users/profile",
      cookies: { access_token: accessCookie! },
    });
    expect(profileRes.statusCode).toBe(200);
    const profileJson = profileRes.json();
    expect(profileJson.user.dailyCalorieGoal).toBe(2000);
    expect(profileJson.user.account).toBeUndefined();
    expect(profileJson.user.password).toBeUndefined();
    expect(profileJson.user.otp).toBeUndefined();

    const refreshRes = await app.inject({
      method: "POST",
      url: "/api/auth/refresh",
      cookies: { refresh_token: refreshCookie! },
    });
    expect(refreshRes.statusCode).toBe(200);
    const rotatedRefresh = refreshRes.cookies.find((c) => c.name === "refresh_token")?.value;
    expect(rotatedRefresh).toBeTruthy();
    expect(rotatedRefresh).not.toBe(refreshCookie);

    const logoutRes = await app.inject({
      method: "POST",
      url: "/api/auth/logout",
      cookies: {
        access_token: accessCookie!,
        refresh_token: rotatedRefresh!,
      },
    });
    expect(logoutRes.statusCode).toBe(200);

    const postLogoutProfileRes = await app.inject({
      method: "GET",
      url: "/api/users/profile",
      cookies: { access_token: accessCookie! },
    });
    expect(postLogoutProfileRes.statusCode).toBe(401);

    await app.close();
  });

  it("detects session refresh token reuse and revokes active session family", async () => {
    const cache = new InMemoryCacheService();
    const { app } = await buildApp({
      prisma: createMockPrisma(),
      cache,
      pingPostgres: async () => ({ ok: true, latencyMs: 1 }),
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    const loginRes = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    const firstRefresh = loginRes.cookies.find((c) => c.name === "refresh_token")!.value;

    const okRefresh = await app.inject({
      method: "POST",
      url: "/api/auth/refresh",
      cookies: { refresh_token: firstRefresh },
    });
    expect(okRefresh.statusCode).toBe(200);
    const secondRefresh = okRefresh.cookies.find((c) => c.name === "refresh_token")!.value;

    const replayRes = await app.inject({
      method: "POST",
      url: "/api/auth/refresh",
      cookies: { refresh_token: firstRefresh },
    });
    expect(replayRes.statusCode).toBe(401);

    const followUpRes = await app.inject({
      method: "POST",
      url: "/api/auth/refresh",
      cookies: { refresh_token: secondRefresh },
    });
    expect(followUpRes.statusCode).toBe(401);

    await app.close();
  });

  it("caches dashboard stats in Redis/cache and invalidates on meal creation", async () => {
    const cache = new InMemoryCacheService();
    const prisma = createMockPrisma();
    const { app } = await buildApp({
      prisma,
      cache,
      pingPostgres: async () => ({ ok: true, latencyMs: 1 }),
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    const loginRes = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    const accessCookie = loginRes.cookies.find((c) => c.name === "access_token")!.value;

    const stats1 = await app.inject({
      method: "GET",
      url: "/api/dashboard/stats?date=2026-12-22",
      cookies: { access_token: accessCookie },
    });
    expect(stats1.statusCode).toBe(200);

    const stats2 = await app.inject({
      method: "GET",
      url: "/api/dashboard/stats?date=2026-12-22",
      cookies: { access_token: accessCookie },
    });
    expect(stats2.statusCode).toBe(200);
    expect((prisma.mealLog.findMany as ReturnType<typeof vi.fn>).mock.calls.length).toBe(1);

    const createMealRes = await app.inject({
      method: "POST",
      url: "/api/meals",
      cookies: { access_token: accessCookie },
      payload: {
        date: "2026-12-22",
        period: "MIDDAY",
        foodName: "Mach Curry (Rui)",
        grams: 150,
        kcalPer100g: 160,
        cookingStyle: "RICH_BHUNA",
      },
    });
    expect(createMealRes.statusCode).toBe(201);
    expect(createMealRes.json().meal.totalKcal).toBe(293);

    const stats3 = await app.inject({
      method: "GET",
      url: "/api/dashboard/stats?date=2026-12-22",
      cookies: { access_token: accessCookie },
    });
    expect(stats3.statusCode).toBe(200);
    expect((prisma.mealLog.findMany as ReturnType<typeof vi.fn>).mock.calls.length).toBe(2);

    await app.close();
  });

  it("generates OpenAPI specification with Swagger enabled", async () => {
    const cache = new InMemoryCacheService();
    const { app } = await buildApp({
      prisma: createMockPrisma(),
      cache,
      pingPostgres: async () => ({ ok: true, latencyMs: 1 }),
      enableRateLimit: false,
      enableSwagger: true,
      logger: false,
    });

    await app.ready();
    const spec = app.swagger() as { paths?: Record<string, unknown> };
    expect(spec.paths).toBeDefined();
    expect(spec.paths?.["/api/health"]).toBeDefined();
    expect(spec.paths?.["/api/auth/login"]).toBeDefined();
    expect(spec.paths?.["/api/meals/"]).toBeDefined();
    expect(spec.paths?.["/api/dashboard/stats"]).toBeDefined();

    await app.close();
  });
});
