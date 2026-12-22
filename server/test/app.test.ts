import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { describe, expect, it, vi } from "vitest";
import { buildApp } from "../src/app";
import type { PrismaClient } from "../src/app/generated/prisma/client";
import { InMemoryCacheService } from "../src/app/lib/redis";
import { signRefreshToken } from "../src/app/lib/tokens";

interface MockUserRow {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
  status: "PENDING" | "ACTIVE" | "BLOCKED";
  phoneNumber: string | null;
  dateOfBirth: Date | null;
  height: number | null;
  weight: number | null;
  gender: "MAN" | "WOMAN" | null;
  dailyCalorieGoal: number;
  createdAt: Date;
  updatedAt: Date;
}

interface MockAccountRow {
  id: string;
  userId: string;
  password: string;
  mustChangePassword: boolean;
  otp: string | null;
  otpExpiresIn: Date | null;
  resetToken: string | null;
  resetTokenExpiry: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

function createMockPrisma() {
  const passwordHash = bcrypt.hashSync("SecretPass123!", 10);
  const users = new Map<string, MockUserRow>();
  const accountsByUserId = new Map<string, MockAccountRow>();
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

  const seedUser: MockUserRow = {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Personal Tracker",
    email: "user@kcalio.local",
    role: "USER",
    status: "ACTIVE",
    phoneNumber: "+8801700000000",
    dateOfBirth: new Date("1998-05-15T12:00:00.000Z"),
    height: 172,
    weight: 68,
    gender: "MAN",
    dailyCalorieGoal: 2000,
    createdAt: new Date("2026-12-01T00:00:00.000Z"),
    updatedAt: new Date("2026-12-01T00:00:00.000Z"),
  };
  users.set(seedUser.id, seedUser);
  accountsByUserId.set(seedUser.id, {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    userId: seedUser.id,
    password: passwordHash,
    mustChangePassword: false,
    otp: "secret_otp_hash",
    otpExpiresIn: new Date("2026-12-30T00:00:00.000Z"),
    resetToken: "secret_reset_hash",
    resetTokenExpiry: new Date("2026-12-30T00:00:00.000Z"),
    createdAt: new Date("2026-12-01T00:00:00.000Z"),
    updatedAt: new Date("2026-12-01T00:00:00.000Z"),
  });

  const adminUser: MockUserRow = {
    id: "22222222-2222-4222-8222-222222222222",
    name: "Kcalio Admin",
    email: "admin@kcalio.local",
    role: "ADMIN",
    status: "ACTIVE",
    phoneNumber: null,
    dateOfBirth: null,
    height: null,
    weight: null,
    gender: null,
    dailyCalorieGoal: 2200,
    createdAt: new Date("2026-12-01T00:00:00.000Z"),
    updatedAt: new Date("2026-12-01T00:00:00.000Z"),
  };
  users.set(adminUser.id, adminUser);
  accountsByUserId.set(adminUser.id, {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    userId: adminUser.id,
    password: passwordHash,
    mustChangePassword: false,
    otp: null,
    otpExpiresIn: null,
    resetToken: null,
    resetTokenExpiry: null,
    createdAt: new Date("2026-12-01T00:00:00.000Z"),
    updatedAt: new Date("2026-12-01T00:00:00.000Z"),
  });

  function findUserRecord(where: { id?: string; email?: string }) {
    for (const u of users.values()) {
      if ((where.id && u.id === where.id) || (where.email && u.email === where.email)) {
        return u;
      }
    }
    return null;
  }

  function countActiveSessions(userId: string, gtDate = new Date()) {
    let count = 0;
    for (const s of sessions.values()) {
      if (s.userId === userId && s.revokedAt === null && s.expiresAt > gtDate) {
        count += 1;
      }
    }
    return count;
  }

  const mockPrisma = {
    $transaction: vi.fn(async (ops: Array<Promise<unknown>>) => Promise.all(ops)),
    user: {
      findUnique: vi.fn(async ({ where }: { where: { id?: string; email?: string } }) => {
        const user = findUserRecord(where);
        if (!user) return null;
        const account = accountsByUserId.get(user.id) ?? null;
        return {
          ...user,
          account: account ? { ...account } : null,
        };
      }),
      findMany: vi.fn(async () =>
        Array.from(users.values()).map((u) => ({
          ...u,
          _count: { sessions: countActiveSessions(u.id) },
        }))
      ),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const id = crypto.randomUUID();
        const now = new Date();
        const newUser: MockUserRow = {
          id,
          name: String(data.name),
          email: String(data.email),
          role: (data.role as "USER" | "ADMIN") ?? "USER",
          status: (data.status as "PENDING" | "ACTIVE" | "BLOCKED") ?? "PENDING",
          phoneNumber: (data.phoneNumber as string | null) ?? null,
          dateOfBirth: (data.dateOfBirth as Date | null) ?? null,
          height: (data.height as number | null) ?? null,
          weight: (data.weight as number | null) ?? null,
          gender: (data.gender as "MAN" | "WOMAN" | null) ?? null,
          dailyCalorieGoal: Number(data.dailyCalorieGoal ?? 2000),
          createdAt: now,
          updatedAt: now,
        };
        users.set(id, newUser);
        const accountCreate = (data.account as { create?: Record<string, unknown> } | undefined)
          ?.create;
        if (accountCreate) {
          accountsByUserId.set(id, {
            id: crypto.randomUUID(),
            userId: id,
            password: String(accountCreate.password),
            mustChangePassword: Boolean(accountCreate.mustChangePassword ?? false),
            otp: (accountCreate.otp as string | null) ?? null,
            otpExpiresIn: (accountCreate.otpExpiresIn as Date | null) ?? null,
            resetToken: null,
            resetTokenExpiry: null,
            createdAt: now,
            updatedAt: now,
          });
        }
        return { ...newUser };
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const user = findUserRecord(where);
        if (!user) return null;
        Object.assign(user, {
          ...(data.name !== undefined ? { name: data.name } : {}),
          ...(data.status !== undefined ? { status: data.status } : {}),
          ...(data.dailyCalorieGoal !== undefined ? { dailyCalorieGoal: data.dailyCalorieGoal } : {}),
          ...(data.phoneNumber !== undefined ? { phoneNumber: data.phoneNumber } : {}),
          ...(data.dateOfBirth !== undefined ? { dateOfBirth: data.dateOfBirth } : {}),
          ...(data.height !== undefined ? { height: data.height } : {}),
          ...(data.weight !== undefined ? { weight: data.weight } : {}),
          ...(data.gender !== undefined ? { gender: data.gender } : {}),
          updatedAt: new Date(),
        });
        const acc = accountsByUserId.get(user.id);
        return {
          ...user,
          account: acc ? { mustChangePassword: acc.mustChangePassword } : null,
        };
      }),
    },
    account: {
      update: vi.fn(async ({ where, data }: { where: { id?: string; userId?: string }; data: Record<string, unknown> }) => {
        for (const acc of accountsByUserId.values()) {
          if ((where.id && acc.id === where.id) || (where.userId && acc.userId === where.userId)) {
            Object.assign(acc, data, { updatedAt: new Date() });
            return { ...acc };
          }
        }
        return null;
      }),
      findFirst: vi.fn(async () => null),
    },
    session: {
      count: vi.fn(async ({ where }: { where: { userId: string } }) =>
        countActiveSessions(where.userId)
      ),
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
          const u = users.get(row.userId)!;
          const acc = accountsByUserId.get(row.userId);
          return {
            ...row,
            user: {
              ...u,
              account: acc ? { mustChangePassword: acc.mustChangePassword } : null,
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
      deleteMany: vi.fn(async ({ where }: { where: { userId?: string } }) => {
        let count = 0;
        for (const [id, row] of sessions.entries()) {
          if (!where.userId || row.userId === where.userId) {
            sessions.delete(id);
            count += 1;
          }
        }
        return { count };
      }),
    },
    foodItem: {
      findMany: vi.fn(async () => []),
      findFirst: vi.fn(async () => null),
    },
    mealLog: {
      findMany: vi.fn(async () => []),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        id: crypto.randomUUID(),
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

  return { mockPrisma: mockPrisma as unknown as PrismaClient, sessions, users };
}

describe("Fastify API integration", () => {
  it("reports healthy status when PostgreSQL and Redis pings succeed", async () => {
    const cache = new InMemoryCacheService();
    const { mockPrisma } = createMockPrisma();
    const { app } = await buildApp({
      prisma: mockPrisma,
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

  it("registers a PENDING user, rejects PENDING login with OTP_REQUIRED, and activates on verify-otp", async () => {
    const cache = new InMemoryCacheService();
    const { mockPrisma } = createMockPrisma();
    const { app } = await buildApp({
      prisma: mockPrisma,
      cache,
      pingPostgres: async () => ({ ok: true, latencyMs: 1 }),
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    const registerRes = await app.inject({
      method: "POST",
      url: "/api/auth/register",
      payload: {
        name: "Nadia Rahman",
        email: "nadia@kcalio.local",
        password: "NewPassword123!",
        confirmPassword: "NewPassword123!",
      },
    });
    expect(registerRes.statusCode).toBe(201);
    const registerBody = registerRes.json();
    expect(registerBody.requiresOtp).toBe(true);
    expect(registerBody.devPreviewOtp).toMatch(/^\d{6}$/);

    // Logging in while PENDING triggers OTP_REQUIRED and sends fresh OTP
    const pendingLoginRes = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: {
        email: "nadia@kcalio.local",
        password: "NewPassword123!",
      },
    });
    expect(pendingLoginRes.statusCode).toBe(403);
    const pendingBody = pendingLoginRes.json();
    expect(pendingBody.code).toBe("OTP_REQUIRED");
    expect(pendingBody.requiresOtp).toBe(true);
    expect(pendingBody.devPreviewOtp).toMatch(/^\d{6}$/);

    // Verify OTP activates user and flags needsOnboarding=true cleanly
    const verifyRes = await app.inject({
      method: "POST",
      url: "/api/auth/verify-otp",
      payload: {
        email: "nadia@kcalio.local",
        otp: pendingBody.devPreviewOtp,
      },
    });
    expect(verifyRes.statusCode).toBe(200);
    const verifyBody = verifyRes.json();
    expect(verifyBody.authenticated).toBe(true);
    expect(verifyBody.user.status).toBe("ACTIVE");
    expect(verifyBody.user.needsOnboarding).toBe(true);
    expect(verifyBody.user.avatarUrl).toBeUndefined();

    await app.close();
  });

  it("enforces max 3 sessions per user and supports forceReplaceSessions=true", async () => {
    const cache = new InMemoryCacheService();
    const { mockPrisma, sessions } = createMockPrisma();
    const { app } = await buildApp({
      prisma: mockPrisma,
      cache,
      pingPostgres: async () => ({ ok: true, latencyMs: 1 }),
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    const tokens: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      const loginRes = await app.inject({
        method: "POST",
        url: "/api/auth/login",
        payload: { email: "user@kcalio.local", password: "SecretPass123!" },
      });
      expect(loginRes.statusCode).toBe(200);
      tokens.push(loginRes.cookies.find((c) => c.name === "access_token")!.value);
    }
    expect(sessions.size).toBe(3);

    // 4th login without forceReplaceSessions -> 409 SESSION_LIMIT_REACHED
    const fourthBlocked = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    expect(fourthBlocked.statusCode).toBe(409);
    expect(fourthBlocked.json()).toMatchObject({
      code: "SESSION_LIMIT_REACHED",
      sessionLimitReached: true,
      activeSessions: 3,
      maxSessions: 3,
    });

    // Retry with forceReplaceSessions: true -> deletes old 3 sessions, logs in with 1 new session
    const forceLogin = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: {
        email: "user@kcalio.local",
        password: "SecretPass123!",
        forceReplaceSessions: true,
      },
    });
    expect(forceLogin.statusCode).toBe(200);
    expect(sessions.size).toBe(1);

    // Old access token rejected via Redis revokedBefore
    const staleRes = await app.inject({
      method: "GET",
      url: "/api/users/profile",
      cookies: { access_token: tokens[0]! },
    });
    expect(staleRes.statusCode).toBe(401);

    const freshToken = forceLogin.cookies.find((c) => c.name === "access_token")!.value;
    const freshRes = await app.inject({
      method: "GET",
      url: "/api/users/profile",
      cookies: { access_token: freshToken },
    });
    expect(freshRes.statusCode).toBe(200);

    await app.close();
  });

  it("allows ADMIN to change user status (deleting all sessions) and blocks BLOCKED logins", async () => {
    const cache = new InMemoryCacheService();
    const { mockPrisma, sessions } = createMockPrisma();
    const { app } = await buildApp({
      prisma: mockPrisma,
      cache,
      pingPostgres: async () => ({ ok: true, latencyMs: 1 }),
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    const userLogin = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    const userAccess = userLogin.cookies.find((c) => c.name === "access_token")!.value;

    // Non-admin rejected from admin list endpoint
    const forbiddenList = await app.inject({
      method: "GET",
      url: "/api/users",
      cookies: { access_token: userAccess },
    });
    expect(forbiddenList.statusCode).toBe(403);

    const adminLogin = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { email: "admin@kcalio.local", password: "SecretPass123!" },
    });
    const adminAccess = adminLogin.cookies.find((c) => c.name === "access_token")!.value;

    // Admin blocks regular user -> deletes regular user's sessions
    const blockRes = await app.inject({
      method: "PATCH",
      url: "/api/users/11111111-1111-4111-8111-111111111111/status",
      cookies: { access_token: adminAccess },
      payload: { status: "BLOCKED" },
    });
    expect(blockRes.statusCode).toBe(200);
    expect(blockRes.json()).toMatchObject({
      deletedSessions: 1,
      user: { status: "BLOCKED", activeSessionCount: 0 },
    });

    // User's old access token is revoked and login fails with ACCOUNT_BLOCKED
    const oldTokenCheck = await app.inject({
      method: "GET",
      url: "/api/users/profile",
      cookies: { access_token: userAccess },
    });
    expect(oldTokenCheck.statusCode).toBe(401);

    const blockedLogin = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    expect(blockedLogin.statusCode).toBe(403);
    expect(blockedLogin.json().code).toBe("ACCOUNT_BLOCKED");

    // Admin sets user back to PENDING -> user must verify OTP to log in
    const setPending = await app.inject({
      method: "PATCH",
      url: "/api/users/11111111-1111-4111-8111-111111111111/status",
      cookies: { access_token: adminAccess },
      payload: { status: "PENDING" },
    });
    expect(setPending.statusCode).toBe(200);

    const pendingLogin = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    expect(pendingLogin.statusCode).toBe(403);
    expect(pendingLogin.json().code).toBe("OTP_REQUIRED");
    expect(sessions.size).toBe(1); // Only admin session remains

    await app.close();
  });

  it("blocks unauthenticated requests and rejects refresh tokens used as access tokens", async () => {
    const cache = new InMemoryCacheService();
    const { mockPrisma } = createMockPrisma();
    const { app } = await buildApp({
      prisma: mockPrisma,
      cache,
      pingPostgres: async () => ({ ok: true, latencyMs: 1 }),
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    const profileRes = await app.inject({ method: "GET", url: "/api/users/profile" });
    expect(profileRes.statusCode).toBe(401);

    const { token: refreshToken } = await signRefreshToken({
      sub: "11111111-1111-4111-8111-111111111111",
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
    const { mockPrisma } = createMockPrisma();
    const { app } = await buildApp({
      prisma: mockPrisma,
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
        status: "ACTIVE",
        gender: "MAN",
        height: 172,
        weight: 68,
        needsOnboarding: false,
      },
    });
    expect(typeof loginBody.user.age).toBe("number");
    expect(loginBody.user.avatarUrl).toBeUndefined();
    expect(loginBody.user.account).toBeUndefined();
    expect(loginBody.user.password).toBeUndefined();
    expect(loginBody.user.otp).toBeUndefined();
    expect(loginBody.user.resetToken).toBeUndefined();

    const accessCookie = loginRes.cookies.find((c) => c.name === "access_token")!.value;
    const refreshCookie = loginRes.cookies.find((c) => c.name === "refresh_token")!.value;

    const refreshRes = await app.inject({
      method: "POST",
      url: "/api/auth/refresh",
      cookies: { refresh_token: refreshCookie },
    });
    expect(refreshRes.statusCode).toBe(200);
    const rotatedRefresh = refreshRes.cookies.find((c) => c.name === "refresh_token")!.value;
    expect(rotatedRefresh).not.toBe(refreshCookie);

    const logoutRes = await app.inject({
      method: "POST",
      url: "/api/auth/logout",
      cookies: {
        access_token: accessCookie,
        refresh_token: rotatedRefresh,
      },
    });
    expect(logoutRes.statusCode).toBe(200);

    const postLogoutProfileRes = await app.inject({
      method: "GET",
      url: "/api/users/profile",
      cookies: { access_token: accessCookie },
    });
    expect(postLogoutProfileRes.statusCode).toBe(401);

    await app.close();
  });

  it("caches dashboard stats in Redis/cache and invalidates on meal creation", async () => {
    const cache = new InMemoryCacheService();
    const { mockPrisma } = createMockPrisma();
    const { app } = await buildApp({
      prisma: mockPrisma,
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
    expect((mockPrisma.mealLog.findMany as ReturnType<typeof vi.fn>).mock.calls.length).toBe(1);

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
    expect((mockPrisma.mealLog.findMany as ReturnType<typeof vi.fn>).mock.calls.length).toBe(2);

    await app.close();
  });

  it("generates OpenAPI specification with Swagger enabled", async () => {
    const cache = new InMemoryCacheService();
    const { mockPrisma } = createMockPrisma();
    const { app } = await buildApp({
      prisma: mockPrisma,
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
    expect(spec.paths?.["/api/auth/register"]).toBeDefined();
    expect(spec.paths?.["/api/auth/verify-otp"]).toBeDefined();
    expect(spec.paths?.["/api/users/"]).toBeDefined();

    await app.close();
  });

  it("enforces OTP brute-force lockout, prevents unauthenticated status enumeration, and preserves DB status enforcement even if Redis cache fails open", async () => {
    const cache = new InMemoryCacheService();
    const { mockPrisma, users } = createMockPrisma();
    const { app } = await buildApp({
      prisma: mockPrisma,
      cache,
      pingPostgres: async () => ({ ok: true, latencyMs: 1 }),
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    // Register a new user -> gets OTP
    const regRes = await app.inject({
      method: "POST",
      url: "/api/auth/register",
      payload: {
        name: "Lockout Test",
        email: "lockout@kcalio.local",
        password: "SecretPass123!",
        confirmPassword: "SecretPass123!",
      },
    });
    expect(regRes.statusCode).toBe(201);
    const validOtp = regRes.json().devPreviewOtp as string;

    // Submit wrong OTP 5 times -> 5th invalid attempt wipes OTP from Account
    for (let i = 0; i < 4; i += 1) {
      const badTry = await app.inject({
        method: "POST",
        url: "/api/auth/verify-otp",
        payload: { email: "lockout@kcalio.local", otp: "000000" },
      });
      expect(badTry.statusCode).toBe(400);
    }

    const fifthBadTry = await app.inject({
      method: "POST",
      url: "/api/auth/verify-otp",
      payload: { email: "lockout@kcalio.local", otp: "000000" },
    });
    expect(fifthBadTry.statusCode).toBe(400);
    expect(fifthBadTry.json().error).toContain("Too many");

    // Even the original valid OTP is now invalidated
    const validAfterLockout = await app.inject({
      method: "POST",
      url: "/api/auth/verify-otp",
      payload: { email: "lockout@kcalio.local", otp: validOtp },
    });
    expect(validAfterLockout.statusCode).toBe(400);

    // Block user@kcalio.local directly in DB without Redis revokedBefore entry (simulating Redis outage)
    const loginRes = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    const activeToken = loginRes.cookies.find((c) => c.name === "access_token")!.value;
    users.get("11111111-1111-4111-8111-111111111111")!.status = "BLOCKED";

    const blockedApiRes = await app.inject({
      method: "GET",
      url: "/api/users/profile",
      cookies: { access_token: activeToken },
    });
    expect(blockedApiRes.statusCode).toBe(403);
    expect(blockedApiRes.json().code).toBe("ACCOUNT_BLOCKED");

    // Unauthenticated send-otp must NOT reveal BLOCKED status
    const enumCheck = await app.inject({
      method: "POST",
      url: "/api/auth/send-otp",
      payload: { email: "user@kcalio.local" },
    });
    expect(enumCheck.statusCode).toBe(200);
    expect(enumCheck.json().devPreviewOtp).toBeUndefined();

    // Restore user and test malformed calendar date + UUID param + Cors denial
    users.get("11111111-1111-4111-8111-111111111111")!.status = "ACTIVE";
    const badDate = await app.inject({
      method: "POST",
      url: "/api/meals",
      cookies: { access_token: activeToken },
      payload: {
        date: "2026-02-31",
        period: "MORNING",
        foodName: "Lal Ruti",
        grams: 100,
        kcalPer100g: 240,
      },
    });
    expect(badDate.statusCode).toBe(400);

    const badParamId = await app.inject({
      method: "DELETE",
      url: "/api/meals/not-a-uuid",
      cookies: { access_token: activeToken },
    });
    expect(badParamId.statusCode).toBe(400);

    const badRange = await app.inject({
      method: "GET",
      url: "/api/meals?from=2026-12-22&to=2026-01-01",
      cookies: { access_token: activeToken },
    });
    expect(badRange.statusCode).toBe(400);

    const evilCors = await app.inject({
      method: "GET",
      url: "/api/health",
      headers: { origin: "https://evil-attacker.example" },
    });
    expect(evilCors.headers["access-control-allow-origin"]).toBeUndefined();

    // Strong password rules enforced across register and password change endpoints
    const weakPasswords = [
      "Short1!", // < 8 chars
      "lowercase1!", // no uppercase
      "UPPERCASE1!", // no lowercase
      "NoNumberPass!", // no number
      "NoSpecial123", // no special char
    ];
    for (const weak of weakPasswords) {
      const regWeak = await app.inject({
        method: "POST",
        url: "/api/auth/register",
        payload: {
          name: "Weak Pass User",
          email: "weak@kcalio.local",
          password: weak,
          confirmPassword: weak,
        },
      });
      expect(regWeak.statusCode).toBe(400);

      const volWeak = await app.inject({
        method: "POST",
        url: "/api/users/change-password-voluntary",
        cookies: { access_token: activeToken },
        payload: {
          currentPassword: "SecretPass123!",
          newPassword: weak,
          confirmPassword: weak,
        },
      });
      expect(volWeak.statusCode).toBe(400);
    }

    await app.close();
  });
});
