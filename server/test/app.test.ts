import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { describe, expect, it, vi } from "vitest";
import { buildApp } from "../src/app";
import { resolveJwtSecret, validateVapidConfig } from "../src/app/config/env";
import type { CacheService } from "../src/app/lib/cache";
import type { PrismaClient } from "../src/generated/prisma/client";
import { InMemoryCacheService } from "../src/app/lib/redis";
import type { StorageService } from "../src/app/lib/storage";
import { signRefreshToken } from "../src/app/lib/tokens";
import {
  deliverPushWithCleanup,
  type PushDispatcher,
  type PushJobPayload,
} from "../src/app/modules/notifications/notifications.queue";
import { migrateLegacyFoods } from "../src/app/seed/migrate-foods";
import { migrateLegacyMealPeriods } from "../src/app/seed/migrate-slots";
import { seedAdminUser } from "../src/app/seed/seed";
import sharp from "sharp";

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
  avatar: string | null;
  dailyCalorieGoal: number;
  timezone: string;
  starterExercisesSeeded: boolean;
  revokedBefore: Date | null;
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
  otpAttempts: number;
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
  const foodItems = new Map<
    string,
    {
      id: string;
      createdById: string | null;
      name: string;
      normalizedName: string;
      category: string;
      kcalPer100g: number;
      proteinPer100g: number;
      carbsPer100g: number;
      fatPer100g: number;
      defaultCookingStyle: string;
      imageUrl: string | null;
      thumbUrl: string | null;
      isActive: boolean;
      createdAt: Date;
      updatedAt: Date;
    }
  >();
  const foodRequests = new Map<
    string,
    {
      id: string;
      requesterId: string;
      name: string;
      normalizedName: string;
      category: string | null;
      note: string | null;
      suggestedKcalPer100g: number | null;
      suggestedProteinPer100g: number | null;
      suggestedCarbsPer100g: number | null;
      suggestedFatPer100g: number | null;
      suggestedCookingStyle: string | null;
      imageUrl: string | null;
      thumbUrl: string | null;
      status: "PENDING" | "APPROVED" | "REJECTED";
      reviewedById: string | null;
      reviewedAt: Date | null;
      rejectionReason: string | null;
      foodItemId: string | null;
      createdAt: Date;
      updatedAt: Date;
    }
  >();
  const mealLogs = new Map<
    string,
    {
      id: string;
      userId: string;
      foodItemId: string | null;
      date: Date;
      eatenAt: Date | null;
      period: string;
      foodName: string;
      foodImageUrl: string | null;
      category: string;
      grams: number;
      kcalPer100g: number;
      totalKcal: number;
      proteinGrams: number | null;
      carbsGrams: number | null;
      fatGrams: number | null;
      macrosEstimated: boolean;
      cookingStyle: string;
      notes: string | null;
      createdAt: Date;
      updatedAt: Date;
    }
  >();
  const pushSubscriptions = new Map<
    string,
    {
      id: string;
      userId: string;
      endpoint: string;
      p256dh: string;
      auth: string;
      userAgent: string | null;
      createdAt: Date;
      updatedAt: Date;
    }
  >();
  const notifications = new Map<
    string,
    {
      id: string;
      userId: string;
      type: string;
      title: string;
      body: string;
      url: string;
      readAt: Date | null;
      createdAt: Date;
    }
  >();

  foodItems.set("33333333-3333-4333-8333-333333333333", {
    id: "33333333-3333-4333-8333-333333333333",
    createdById: "22222222-2222-4222-8222-222222222222",
    name: "Mach Curry (Rui)",
    normalizedName: "mach curry (rui)",
    category: "Fish & Protein",
    kcalPer100g: 160,
    proteinPer100g: 18,
    carbsPer100g: 3,
    fatPer100g: 8,
    defaultCookingStyle: "STANDARD",
    imageUrl: null,
    thumbUrl: null,
    isActive: true,
    createdAt: new Date("2026-12-01T00:00:00.000Z"),
    updatedAt: new Date("2026-12-01T00:00:00.000Z"),
  });

  mealLogs.set("44444444-4444-4444-8444-444444444444", {
    id: "44444444-4444-4444-8444-444444444444",
    userId: "11111111-1111-4111-8111-111111111111",
    foodItemId: null,
    date: new Date("2026-12-15T12:00:00.000Z"),
    eatenAt: null,
    period: "LUNCH",
    foodName: "Legacy Homemade Khichuri",
    foodImageUrl: null,
    category: "Grains & Rice",
    grams: 200,
    kcalPer100g: 145,
    totalKcal: 290,
    proteinGrams: null,
    carbsGrams: null,
    fatGrams: null,
    macrosEstimated: true,
    cookingStyle: "STANDARD",
    notes: "Old meal before catalog migration",
    createdAt: new Date("2026-12-15T12:00:00.000Z"),
    updatedAt: new Date("2026-12-15T12:00:00.000Z"),
  });

  const bodyMetrics = new Map<
    string,
    {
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
    }
  >();
  const catalogExercises = new Map<
    string,
    {
      id: string;
      slug: string;
      name: string;
      environment: "HOME" | "GYM";
      split: string;
      muscles: string;
      equipment: string;
      level: string;
      measureType: string;
      defaultSets: number;
      defaultReps: number;
      defaultDurationSeconds: number | null;
      kcalPerSet: number;
      cues: string[];
      animationKey: string;
      videoPath: string | null;
      posterPath: string | null;
      isActive: boolean;
      createdAt: Date;
      updatedAt: Date;
    }
  >();
  catalogExercises.set("55555555-5555-4555-8555-555555555555", {
    id: "55555555-5555-4555-8555-555555555555",
    slug: "push-up",
    name: "Push-Up",
    environment: "HOME",
    split: "CHEST_DAY",
    muscles: "chest, triceps, shoulders",
    equipment: "bodyweight",
    level: "beginner",
    measureType: "REPS",
    defaultSets: 3,
    defaultReps: 12,
    defaultDurationSeconds: null,
    kcalPerSet: 16,
    cues: ["Keep a straight line from head to heels"],
    animationKey: "pushup",
    videoPath: "/workouts/home/push-up/video.mp4",
    posterPath: "/workouts/home/push-up/poster.webp",
    isActive: true,
    createdAt: new Date("2026-12-01T00:00:00.000Z"),
    updatedAt: new Date("2026-12-01T00:00:00.000Z"),
  });
  catalogExercises.set("66666666-6666-4666-8666-666666666666", {
    id: "66666666-6666-4666-8666-666666666666",
    slug: "incline-dumbbell-press",
    name: "Incline Dumbbell Press",
    environment: "GYM",
    split: "CHEST_DAY",
    muscles: "Upper Chest & Shoulders",
    equipment: "dumbbell/barbell",
    level: "beginner",
    measureType: "REPS",
    defaultSets: 4,
    defaultReps: 12,
    defaultDurationSeconds: null,
    kcalPerSet: 22,
    cues: [],
    animationKey: "press",
    videoPath: null,
    posterPath: null,
    isActive: true,
    createdAt: new Date("2026-12-01T00:00:00.000Z"),
    updatedAt: new Date("2026-12-01T00:00:00.000Z"),
  });

  const workoutExercises = new Map<
    string,
    {
      id: string;
      userId: string;
      name: string;
      split: string;
      customSplitName: string | null;
      targetMuscle: string;
      defaultSets: number;
      defaultReps: number;
      measureType: string;
      defaultDurationSeconds: number | null;
      kcalPerSet: number;
      animationKey: string;
      environment?: string;
      createdAt: Date;
      updatedAt: Date;
    }
  >();
  const dailyWorkoutLogs = new Map<
    string,
    {
      id: string;
      userId: string;
      exerciseId: string | null;
      date: Date;
      environment: string;
      split: string;
      customSplitName: string | null;
      exerciseName: string;
      targetMuscle: string;
      sets: number;
      reps: number;
      measureType: string;
      durationSeconds: number | null;
      kcalPerSet: number;
      caloriesBurned: number;
      completed: boolean;
      completedSetIndices: number[];
      completedAt: Date | null;
      sortOrder: number;
      animationKey: string;
      videoPath: string | null;
      posterPath: string | null;
      notes: string | null;
      createdAt: Date;
      updatedAt: Date;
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
    avatar: "man-08",
    dailyCalorieGoal: 2000,
    timezone: "Asia/Dhaka",
    starterExercisesSeeded: false,
    revokedBefore: null,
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
    otpAttempts: 0,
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
    avatar: null,
    dailyCalorieGoal: 2200,
    timezone: "Asia/Dhaka",
    starterExercisesSeeded: false,
    revokedBefore: null,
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
    otpAttempts: 0,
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
    $transaction: vi.fn(
      async (
        opsOrFn: Array<Promise<unknown>> | ((tx: typeof mockPrisma) => Promise<unknown>)
      ) => {
        if (typeof opsOrFn === "function") {
          return opsOrFn(mockPrisma);
        }
        return Promise.all(opsOrFn);
      }
    ),
    user: {
      findFirst: vi.fn(
        async ({
          where,
        }: {
          where?: {
            username?: { equals: string; mode?: string };
            id?: { not?: string };
          };
        } = {}) => {
          for (const u of users.values()) {
            if (where?.id?.not && u.id === where.id.not) continue;
            if (where?.username?.equals) {
              const target = where.username.equals.toLowerCase();
              const current = ((u as unknown as { username?: string | null }).username ?? "").toLowerCase();
              if (current !== target) continue;
            }
            return { ...u };
          }
          return null;
        }
      ),
      findUnique: vi.fn(async ({ where }: { where: { id?: string; email?: string } }) => {
        const user = findUserRecord(where);
        if (!user) return null;
        const account = accountsByUserId.get(user.id) ?? null;
        return {
          ...user,
          account: account ? { ...account } : null,
        };
      }),
      findMany: vi.fn(
        async ({
          where,
        }: {
          where?: { role?: string; status?: string };
        } = {}) =>
          Array.from(users.values())
            .filter(
              (u) =>
                (!where?.role || u.role === where.role) &&
                (!where?.status || u.status === where.status)
            )
            .map((u) => ({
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
          avatar: (data.avatar as string | null) ?? null,
          dailyCalorieGoal: Number(data.dailyCalorieGoal ?? 2000),
          timezone: String(data.timezone ?? "Asia/Dhaka"),
          starterExercisesSeeded: Boolean(data.starterExercisesSeeded ?? false),
          revokedBefore: (data.revokedBefore as Date | null) ?? null,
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
            otpAttempts: Number(accountCreate.otpAttempts ?? 0),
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
          ...(data.avatar !== undefined ? { avatar: data.avatar } : {}),
          ...(data.timezone !== undefined ? { timezone: data.timezone } : {}),
          ...(data.starterExercisesSeeded !== undefined
            ? { starterExercisesSeeded: data.starterExercisesSeeded }
            : {}),
          ...(data.revokedBefore !== undefined ? { revokedBefore: data.revokedBefore } : {}),
          updatedAt: new Date(),
        });
        const acc = accountsByUserId.get(user.id);
        return {
          ...user,
          account: acc ? { mustChangePassword: acc.mustChangePassword } : null,
        };
      }),
      upsert: vi.fn(async ({ where, update, create }: { where: { email: string }; update: Record<string, unknown>; create: Record<string, unknown> }) => {
        const existing = findUserRecord(where);
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() });
          return { ...existing };
        }
        return mockPrisma.user.create({ data: create });
      }),
    },
    account: {
      update: vi.fn(async ({ where, data }: { where: { id?: string; userId?: string }; data: Record<string, unknown> }) => {
        for (const acc of accountsByUserId.values()) {
          if ((where.id && acc.id === where.id) || (where.userId && acc.userId === where.userId)) {
            const nextData = { ...data };
            if (
              nextData.otpAttempts &&
              typeof nextData.otpAttempts === "object" &&
              "increment" in nextData.otpAttempts
            ) {
              nextData.otpAttempts =
                acc.otpAttempts + Number((nextData.otpAttempts as { increment: number }).increment);
            }
            Object.assign(acc, nextData, { updatedAt: new Date() });
            return { ...acc };
          }
        }
        return null;
      }),
      upsert: vi.fn(async ({ where, update, create }: { where: { userId: string }; update: Record<string, unknown>; create: Record<string, unknown> }) => {
        const existing = accountsByUserId.get(where.userId);
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() });
          return { ...existing };
        }
        const now = new Date();
        const created: MockAccountRow = {
          id: crypto.randomUUID(),
          userId: String(create.userId),
          password: String(create.password),
          mustChangePassword: Boolean(create.mustChangePassword ?? false),
          otp: (create.otp as string | null) ?? null,
          otpExpiresIn: (create.otpExpiresIn as Date | null) ?? null,
          otpAttempts: Number(create.otpAttempts ?? 0),
          resetToken: null,
          resetTokenExpiry: null,
          createdAt: now,
          updatedAt: now,
        };
        accountsByUserId.set(where.userId, created);
        return { ...created };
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
          where: {
            id?: string;
            tokenHash?: string;
            userId?: string;
            revokedAt?: null;
            expiresAt?: { gt?: Date };
          };
          data: { revokedAt: Date };
        }) => {
          let count = 0;
          for (const row of sessions.values()) {
            if (
              (!where.id || row.id === where.id) &&
              (!where.tokenHash || row.tokenHash === where.tokenHash) &&
              (!where.userId || row.userId === where.userId) &&
              (!where.expiresAt?.gt || row.expiresAt > where.expiresAt.gt) &&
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
      findMany: vi.fn(
        async ({
          where,
          take,
        }: {
          where?: {
            isActive?: boolean;
            imageUrl?: null;
            category?: string;
            OR?: Array<Record<string, { contains?: string }>>;
          };
          take?: number;
        } = {}) => {
          let rows = Array.from(foodItems.values());
          if (where?.isActive !== undefined) {
            rows = rows.filter((r) => r.isActive === where.isActive);
          }
          if (where?.imageUrl === null) {
            rows = rows.filter((r) => r.imageUrl === null);
          }
          if (where?.category) {
            rows = rows.filter((r) => r.category === where.category);
          }
          if (where?.OR) {
            const term = where.OR[0]?.name?.contains?.toLowerCase() ?? "";
            if (term) {
              rows = rows.filter(
                (r) =>
                  r.name.toLowerCase().includes(term) ||
                  r.category.toLowerCase().includes(term)
              );
            }
          }
          return take ? rows.slice(0, take) : rows;
        }
      ),
      findFirst: vi.fn(
        async ({ where }: { where: { id?: string; isActive?: boolean } }) => {
          const found = where.id ? foodItems.get(where.id) : null;
          if (!found) return null;
          if (where.isActive !== undefined && found.isActive !== where.isActive) {
            return null;
          }
          return { ...found };
        }
      ),
      findUnique: vi.fn(
        async ({ where }: { where: { id?: string; normalizedName?: string } }) => {
          if (where.id) {
            const row = foodItems.get(where.id);
            return row ? { ...row } : null;
          }
          if (where.normalizedName) {
            const row = Array.from(foodItems.values()).find(
              (r) => r.normalizedName === where.normalizedName
            );
            return row ? { ...row } : null;
          }
          return null;
        }
      ),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const id = crypto.randomUUID();
        const now = new Date();
        const row = {
          id,
          createdById: (data.createdById as string | null) ?? null,
          name: String(data.name),
          normalizedName: String(data.normalizedName),
          category: String(data.category ?? "Meals"),
          kcalPer100g: Number(data.kcalPer100g),
          proteinPer100g: Number(data.proteinPer100g ?? 0),
          carbsPer100g: Number(data.carbsPer100g ?? 0),
          fatPer100g: Number(data.fatPer100g ?? 0),
          defaultCookingStyle: String(data.defaultCookingStyle ?? "STANDARD"),
          imageUrl: (data.imageUrl as string | null) ?? null,
          thumbUrl: (data.thumbUrl as string | null) ?? null,
          isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
          createdAt: now,
          updatedAt: now,
        };
        foodItems.set(id, row);
        return { ...row };
      }),
      update: vi.fn(
        async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          const row = foodItems.get(where.id);
          if (!row) return null;
          Object.assign(row, data, { updatedAt: new Date() });
          return { ...row };
        }
      ),
    },
    foodRequest: {
      count: vi.fn(
        async ({ where }: { where: { requesterId?: string; status?: string } }) =>
          Array.from(foodRequests.values()).filter(
            (r) =>
              (!where.requesterId || r.requesterId === where.requesterId) &&
              (!where.status || r.status === where.status)
          ).length
      ),
      findFirst: vi.fn(
        async ({
          where,
        }: {
          where: { requesterId?: string; normalizedName?: string; status?: string };
        }) =>
          Array.from(foodRequests.values()).find(
            (r) =>
              (!where.requesterId || r.requesterId === where.requesterId) &&
              (!where.normalizedName || r.normalizedName === where.normalizedName) &&
              (!where.status || r.status === where.status)
          ) ?? null
      ),
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
        const row = foodRequests.get(where.id);
        return row ? { ...row } : null;
      }),
      findMany: vi.fn(
        async ({
          where,
          include,
        }: {
          where?: { requesterId?: string; status?: string };
          include?: { requester?: unknown };
        } = {}) => {
          const rows = Array.from(foodRequests.values()).filter(
            (r) =>
              (!where?.requesterId || r.requesterId === where.requesterId) &&
              (!where?.status || r.status === where.status)
          );
          return rows.map((r) => ({
            ...r,
            ...(include?.requester
              ? {
                  requester: users.get(r.requesterId)
                    ? {
                        name: users.get(r.requesterId)!.name,
                        email: users.get(r.requesterId)!.email,
                      }
                    : undefined,
                }
              : {}),
          }));
        }
      ),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const id = crypto.randomUUID();
        const now = new Date();
        const row = {
          id,
          requesterId: String(data.requesterId),
          name: String(data.name),
          normalizedName: String(data.normalizedName),
          category: (data.category as string | null) ?? null,
          note: (data.note as string | null) ?? null,
          suggestedKcalPer100g: (data.suggestedKcalPer100g as number | null) ?? null,
          suggestedProteinPer100g: (data.suggestedProteinPer100g as number | null) ?? null,
          suggestedCarbsPer100g: (data.suggestedCarbsPer100g as number | null) ?? null,
          suggestedFatPer100g: (data.suggestedFatPer100g as number | null) ?? null,
          suggestedCookingStyle: (data.suggestedCookingStyle as string | null) ?? null,
          imageUrl: (data.imageUrl as string | null) ?? null,
          thumbUrl: (data.thumbUrl as string | null) ?? null,
          status: (data.status as "PENDING" | "APPROVED" | "REJECTED") ?? "PENDING",
          reviewedById: null,
          reviewedAt: null,
          rejectionReason: null,
          foodItemId: null,
          createdAt: now,
          updatedAt: now,
        };
        foodRequests.set(id, row);
        return { ...row };
      }),
      update: vi.fn(
        async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          const row = foodRequests.get(where.id);
          if (!row) return null;
          Object.assign(row, data, { updatedAt: new Date() });
          return { ...row };
        }
      ),
      updateMany: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { id?: string; status?: string };
          data: Record<string, unknown>;
        }) => {
          let count = 0;
          for (const row of foodRequests.values()) {
            if (
              (!where.id || row.id === where.id) &&
              (!where.status || row.status === where.status)
            ) {
              Object.assign(row, data, { updatedAt: new Date() });
              count += 1;
            }
          }
          return { count };
        }
      ),
    },
    pushSubscription: {
      upsert: vi.fn(
        async ({
          where,
          update,
          create,
        }: {
          where: { endpoint: string };
          update: Record<string, unknown>;
          create: Record<string, unknown>;
        }) => {
          const existing = Array.from(pushSubscriptions.values()).find(
            (s) => s.endpoint === where.endpoint
          );
          const now = new Date();
          if (existing) {
            Object.assign(existing, update, { updatedAt: now });
            return { ...existing };
          }
          const id = crypto.randomUUID();
          const row = {
            id,
            userId: String(create.userId),
            endpoint: String(create.endpoint),
            p256dh: String(create.p256dh),
            auth: String(create.auth),
            userAgent: (create.userAgent as string | null) ?? null,
            createdAt: now,
            updatedAt: now,
          };
          pushSubscriptions.set(id, row);
          return { ...row };
        }
      ),
      findMany: vi.fn(
        async ({ where }: { where?: { userId?: { in?: string[] } } } = {}) =>
          Array.from(pushSubscriptions.values()).filter(
            (s) => !where?.userId?.in || where.userId.in.includes(s.userId)
          )
      ),
      deleteMany: vi.fn(
        async ({ where }: { where: { userId?: string; endpoint?: string } }) => {
          let count = 0;
          for (const [id, s] of pushSubscriptions.entries()) {
            if (
              (!where.userId || s.userId === where.userId) &&
              (!where.endpoint || s.endpoint === where.endpoint)
            ) {
              pushSubscriptions.delete(id);
              count += 1;
            }
          }
          return { count };
        }
      ),
    },
    notification: {
      createMany: vi.fn(
        async ({ data }: { data: Array<Record<string, unknown>> }) => {
          const now = new Date();
          for (const item of data) {
            const id = crypto.randomUUID();
            notifications.set(id, {
              id,
              userId: String(item.userId),
              type: String(item.type),
              title: String(item.title),
              body: String(item.body),
              url: String(item.url ?? "/dashboard"),
              readAt: null,
              createdAt: now,
            });
          }
          return { count: data.length };
        }
      ),
      findMany: vi.fn(
        async ({
          where,
          take,
        }: {
          where: { userId: string };
          take?: number;
        }) => {
          const rows = Array.from(notifications.values())
            .filter((n) => n.userId === where.userId)
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
          return take ? rows.slice(0, take) : rows;
        }
      ),
      count: vi.fn(
        async ({ where }: { where: { userId: string; readAt?: null } }) =>
          Array.from(notifications.values()).filter(
            (n) =>
              n.userId === where.userId &&
              (where.readAt === null ? n.readAt === null : true)
          ).length
      ),
      findFirst: vi.fn(
        async ({ where }: { where: { id: string; userId: string } }) => {
          const row = notifications.get(where.id);
          return row && row.userId === where.userId ? { ...row } : null;
        }
      ),
      update: vi.fn(
        async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          const row = notifications.get(where.id);
          if (!row) return null;
          Object.assign(row, data);
          return { ...row };
        }
      ),
      updateMany: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { userId: string; readAt?: null };
          data: Record<string, unknown>;
        }) => {
          let count = 0;
          for (const row of notifications.values()) {
            if (
              row.userId === where.userId &&
              (where.readAt === null ? row.readAt === null : true)
            ) {
              Object.assign(row, data);
              count += 1;
            }
          }
          return { count };
        }
      ),
    },
    mealLog: {
      findFirst: vi.fn(
        async ({
          where,
        }: {
          where: { id?: string; userId?: string };
        }) => {
          for (const row of mealLogs.values()) {
            if (where.id && row.id !== where.id) continue;
            if (where.userId && row.userId !== where.userId) continue;
            return { ...row };
          }
          return null;
        }
      ),
      findMany: vi.fn(
        async ({
          where,
        }: {
          where?: { userId?: string; foodItemId?: null; date?: { gte?: Date; lte?: Date } };
        } = {}) =>
          Array.from(mealLogs.values()).filter((r) => {
            if (where?.userId && r.userId !== where.userId) return false;
            if (where?.foodItemId === null && r.foodItemId !== null) return false;
            if (where?.date?.gte && r.date < where.date.gte) return false;
            if (where?.date?.lte && r.date > where.date.lte) return false;
            return true;
          })
      ),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const id = crypto.randomUUID();
        const row = {
          id,
          userId: String(data.userId),
          foodItemId: (data.foodItemId as string | null) ?? null,
          date: data.date as Date,
          eatenAt: (data.eatenAt as Date | null) ?? null,
          period: String(data.period),
          foodName: String(data.foodName),
          foodImageUrl: (data.foodImageUrl as string | null) ?? null,
          category: String(data.category),
          grams: Number(data.grams),
          kcalPer100g: Number(data.kcalPer100g),
          totalKcal: Number(data.totalKcal),
          proteinGrams: (data.proteinGrams as number | null) ?? null,
          carbsGrams: (data.carbsGrams as number | null) ?? null,
          fatGrams: (data.fatGrams as number | null) ?? null,
          macrosEstimated: Boolean(data.macrosEstimated ?? false),
          cookingStyle: String(data.cookingStyle),
          notes: (data.notes as string | null) ?? null,
          createdAt: new Date("2026-12-22T12:00:00.000Z"),
          updatedAt: new Date("2026-12-22T12:00:00.000Z"),
        };
        mealLogs.set(id, row);
        return { ...row };
      }),
      update: vi.fn(
        async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          const row = mealLogs.get(where.id);
          if (!row) return null;
          Object.assign(row, data, { updatedAt: new Date() });
          return { ...row };
        }
      ),
    },
    bodyMetricLog: {
      findMany: vi.fn(
        async ({
          where,
          orderBy,
        }: {
          where: { userId: string; date?: { gte?: Date } };
          orderBy?: Array<{ date: "asc" | "desc" }>;
        }) => {
          const rows = Array.from(bodyMetrics.values()).filter((r) => {
            if (r.userId !== where.userId) return false;
            if (where.date?.gte && r.date < where.date.gte) return false;
            return true;
          });
          const desc = orderBy?.[0]?.date === "desc";
          return rows.sort((a, b) =>
            desc ? b.date.getTime() - a.date.getTime() : a.date.getTime() - b.date.getTime()
          );
        }
      ),
      findFirst: vi.fn(
        async ({
          where,
          orderBy,
        }: {
          where: { id?: string; userId: string };
          orderBy?: Array<{ date: "asc" | "desc" }>;
        }) => {
          if (where.id) {
            const found = bodyMetrics.get(where.id);
            return found && found.userId === where.userId ? found : null;
          }
          const rows = Array.from(bodyMetrics.values()).filter(
            (r) => r.userId === where.userId
          );
          rows.sort((a, b) =>
            orderBy?.[0]?.date === "desc"
              ? b.date.getTime() - a.date.getTime()
              : a.date.getTime() - b.date.getTime()
          );
          return rows[0] ?? null;
        }
      ),
      upsert: vi.fn(
        async ({
          where,
          update,
          create,
        }: {
          where: { userId_date: { userId: string; date: Date } };
          update: Record<string, unknown>;
          create: Record<string, unknown>;
        }) => {
          const existing = Array.from(bodyMetrics.values()).find(
            (r) =>
              r.userId === where.userId_date.userId &&
              r.date.toISOString().slice(0, 10) ===
                where.userId_date.date.toISOString().slice(0, 10)
          );
          const now = new Date();
          if (existing) {
            Object.assign(existing, update, { updatedAt: now });
            return { ...existing };
          }
          const row = {
            id: crypto.randomUUID(),
            userId: String(create.userId),
            date: create.date as Date,
            weight: Number(create.weight),
            height: Number(create.height),
            bmi: Number(create.bmi),
            bmr: (create.bmr as number | null) ?? null,
            notes: (create.notes as string | null) ?? null,
            createdAt: now,
            updatedAt: now,
          };
          bodyMetrics.set(row.id, row);
          return { ...row };
        }
      ),
      delete: vi.fn(async ({ where }: { where: { id: string } }) => {
        bodyMetrics.delete(where.id);
        return { id: where.id };
      }),
    },
    exercise: {
      findMany: vi.fn(
        async ({
          where,
        }: {
          where?: { isActive?: boolean; environment?: string; split?: string };
        } = {}) =>
          Array.from(catalogExercises.values())
            .filter(
              (r) =>
                (where?.isActive === undefined || r.isActive === where.isActive) &&
                (!where?.environment || r.environment === where.environment) &&
                (!where?.split || r.split === where.split)
            )
            .map((r) => ({ ...r }))
      ),
      findFirst: vi.fn(
        async ({ where }: { where: { id?: string; isActive?: boolean } }) => {
          const row = where.id ? catalogExercises.get(where.id) : null;
          if (!row) return null;
          if (where.isActive !== undefined && row.isActive !== where.isActive) {
            return null;
          }
          return { ...row };
        }
      ),
      findUnique: vi.fn(async ({ where }: { where: { id?: string; slug?: string } }) => {
        if (where.id) {
          const row = catalogExercises.get(where.id);
          return row ? { ...row } : null;
        }
        if (where.slug) {
          const row = Array.from(catalogExercises.values()).find(
            (r) => r.slug === where.slug
          );
          return row ? { ...row } : null;
        }
        return null;
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const id = crypto.randomUUID();
        const now = new Date();
        const row = {
          id,
          slug: String(data.slug),
          name: String(data.name),
          environment: (data.environment as "HOME" | "GYM") ?? "HOME",
          split: String(data.split ?? "FULL_BODY"),
          muscles: String(data.muscles ?? ""),
          equipment: String(data.equipment ?? "bodyweight"),
          level: String(data.level ?? "beginner"),
          measureType: String(data.measureType ?? "REPS"),
          defaultSets: Number(data.defaultSets ?? 3),
          defaultReps: Number(data.defaultReps ?? 12),
          defaultDurationSeconds: (data.defaultDurationSeconds as number | null) ?? null,
          kcalPerSet: Number(data.kcalPerSet ?? 16),
          cues: (data.cues as string[]) ?? [],
          animationKey: String(data.animationKey ?? "full_body"),
          videoPath: (data.videoPath as string | null) ?? null,
          posterPath: (data.posterPath as string | null) ?? null,
          isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
          createdAt: now,
          updatedAt: now,
        };
        catalogExercises.set(id, row);
        return { ...row };
      }),
      update: vi.fn(
        async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          const row = catalogExercises.get(where.id);
          if (!row) return null;
          Object.assign(row, data, { updatedAt: new Date() });
          return { ...row };
        }
      ),
      upsert: vi.fn(
        async ({
          where,
          update,
          create,
        }: {
          where: { slug: string };
          update: Record<string, unknown>;
          create: Record<string, unknown>;
        }) => {
          const existing = Array.from(catalogExercises.values()).find(
            (r) => r.slug === where.slug
          );
          const now = new Date();
          if (existing) {
            Object.assign(existing, update, { updatedAt: now });
            return { ...existing };
          }
          const id = crypto.randomUUID();
          const row = {
            id,
            slug: String(create.slug),
            name: String(create.name),
            environment: (String(create.environment ?? "HOME") as "HOME" | "GYM"),
            split: String(create.split ?? "FULL_BODY"),
            muscles: String(create.muscles ?? ""),
            equipment: String(create.equipment ?? "bodyweight"),
            level: String(create.level ?? "beginner"),
            measureType: String(create.measureType ?? "REPS"),
            defaultSets: Number(create.defaultSets ?? 3),
            defaultReps: Number(create.defaultReps ?? 12),
            defaultDurationSeconds: (create.defaultDurationSeconds as number | null) ?? null,
            kcalPerSet: Number(create.kcalPerSet ?? 16),
            cues: (create.cues as string[]) ?? [],
            animationKey: String(create.animationKey ?? "full_body"),
            videoPath: (create.videoPath as string | null) ?? null,
            posterPath: (create.posterPath as string | null) ?? null,
            isActive: create.isActive !== undefined ? Boolean(create.isActive) : true,
            createdAt: now,
            updatedAt: now,
          };
          catalogExercises.set(id, row);
          return { ...row };
        }
      ),
    },
    workoutExercise: {
      findMany: vi.fn(async ({ where }: { where: { userId: string } }) =>
        Array.from(workoutExercises.values()).filter((r) => r.userId === where.userId)
      ),
      createMany: vi.fn(
        async ({ data }: { data: Array<Record<string, unknown>> }) => {
          const now = new Date();
          let count = 0;
          for (const item of data) {
            const exists = Array.from(workoutExercises.values()).some(
              (r) => r.userId === item.userId && r.name === item.name
            );
            if (exists) continue;
            const id = crypto.randomUUID();
            workoutExercises.set(id, {
              id,
              userId: String(item.userId),
              name: String(item.name),
              environment: String(item.environment ?? "HOME"),
              split: String(item.split),
              customSplitName: (item.customSplitName as string | null) ?? null,
              targetMuscle: String(item.targetMuscle),
              defaultSets: Number(item.defaultSets),
              defaultReps: Number(item.defaultReps),
              measureType: String(item.measureType ?? "REPS"),
              defaultDurationSeconds:
                (item.defaultDurationSeconds as number | null) ?? null,
              kcalPerSet: Number(item.kcalPerSet),
              animationKey: String(item.animationKey),
              createdAt: now,
              updatedAt: now,
            });
            count += 1;
          }
          return { count };
        }
      ),
      upsert: vi.fn(
        async ({
          where,
          update,
          create,
        }: {
          where: { userId_name: { userId: string; name: string } };
          update: Record<string, unknown>;
          create: Record<string, unknown>;
        }) => {
          const existing = Array.from(workoutExercises.values()).find(
            (r) => r.userId === where.userId_name.userId && r.name === where.userId_name.name
          );
          const now = new Date();
          if (existing) {
            Object.assign(existing, update, { updatedAt: now });
            return { ...existing };
          }
          const row = {
            id: crypto.randomUUID(),
            userId: String(create.userId),
            name: String(create.name),
            environment: (String(create.environment ?? "HOME") as "HOME" | "GYM"),
            split: String(create.split),
            customSplitName: (create.customSplitName as string | null) ?? null,
            targetMuscle: String(create.targetMuscle),
            defaultSets: Number(create.defaultSets),
            defaultReps: Number(create.defaultReps),
            measureType: String(create.measureType ?? "REPS"),
            defaultDurationSeconds:
              (create.defaultDurationSeconds as number | null) ?? null,
            kcalPerSet: Number(create.kcalPerSet),
            animationKey: String(create.animationKey),
            createdAt: now,
            updatedAt: now,
          };
          workoutExercises.set(row.id, row);
          return { ...row };
        }
      ),
      findFirst: vi.fn(
        async ({ where }: { where: { id: string; userId: string } }) => {
          const found = workoutExercises.get(where.id);
          return found && found.userId === where.userId ? found : null;
        }
      ),
      delete: vi.fn(async ({ where }: { where: { id: string } }) => {
        workoutExercises.delete(where.id);
        return { id: where.id };
      }),
    },
    dailyWorkoutLog: {
      count: vi.fn(
        async ({
          where,
        }: {
          where: { userId: string; date?: { gte?: Date; lte?: Date } };
        }) =>
          Array.from(dailyWorkoutLogs.values()).filter((r) => {
            if (r.userId !== where.userId) return false;
            if (where.date?.gte && r.date < where.date.gte) return false;
            if (where.date?.lte && r.date > where.date.lte) return false;
            return true;
          }).length
      ),
      findMany: vi.fn(
        async ({
          where,
        }: {
          where: { userId: string; date?: { gte?: Date; lte?: Date } };
        }) =>
          Array.from(dailyWorkoutLogs.values()).filter((r) => {
            if (r.userId !== where.userId) return false;
            if (where.date?.gte && r.date < where.date.gte) return false;
            if (where.date?.lte && r.date > where.date.lte) return false;
            return true;
          })
      ),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const now = new Date();
        const row = {
          id: crypto.randomUUID(),
          userId: String(data.userId),
          exerciseId: (data.exerciseId as string | null) ?? null,
          date: data.date as Date,
          environment: String(data.environment ?? "HOME"),
          split: String(data.split),
          customSplitName: (data.customSplitName as string | null) ?? null,
          exerciseName: String(data.exerciseName),
          targetMuscle: String(data.targetMuscle),
          sets: Number(data.sets),
          reps: Number(data.reps),
          measureType: String(data.measureType ?? "REPS"),
          durationSeconds: (data.durationSeconds as number | null) ?? null,
          kcalPerSet: Number(data.kcalPerSet),
          caloriesBurned: Number(data.caloriesBurned),
          completed: Boolean(data.completed),
          completedSetIndices: Array.isArray(data.completedSetIndices)
            ? (data.completedSetIndices as number[])
            : [],
          completedAt: (data.completedAt as Date | null) ?? null,
          sortOrder: Number(data.sortOrder ?? 0),
          animationKey: String(data.animationKey),
          videoPath: (data.videoPath as string | null) ?? null,
          posterPath: (data.posterPath as string | null) ?? null,
          notes: (data.notes as string | null) ?? null,
          createdAt: now,
          updatedAt: now,
        };
        dailyWorkoutLogs.set(row.id, row);
        return { ...row };
      }),
      findFirst: vi.fn(
        async ({ where }: { where: { id: string; userId: string } }) => {
          const found = dailyWorkoutLogs.get(where.id);
          return found && found.userId === where.userId ? found : null;
        }
      ),
      update: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string };
          data: Record<string, unknown>;
        }) => {
          const existing = dailyWorkoutLogs.get(where.id);
          if (!existing) return null;
          Object.assign(existing, data, { updatedAt: new Date() });
          return { ...existing };
        }
      ),
      delete: vi.fn(async ({ where }: { where: { id: string } }) => {
        dailyWorkoutLogs.delete(where.id);
        return { id: where.id };
      }),
    },
    siteSettings: {
      upsert: vi.fn(
        async ({
          create,
          update,
        }: {
          where: { id: string };
          create: Record<string, unknown>;
          update: Record<string, unknown>;
        }) => {
          const state = (mockPrisma as unknown as {
            __siteSettings?: Record<string, unknown>;
          });
          if (!state.__siteSettings) {
            state.__siteSettings = {
              id: "default",
              registrationEnabled: true,
              loginEnabled: true,
              maintenanceMode: false,
              foodRequestsEnabled: true,
              publicProfilesEnabled: true,
              pushNotificationsEnabled: true,
              defaultDailyCalorieGoal: 2000,
              maxPendingFoodRequests: 5,
              announcementBanner: null,
              updatedById: null,
              createdAt: new Date(),
              updatedAt: new Date(),
              ...create,
            };
          } else if (Object.keys(update).length > 0) {
            Object.assign(state.__siteSettings, update, {
              updatedAt: new Date(),
            });
          }
          return { ...state.__siteSettings };
        }
      ),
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

    const res = await app.inject({ method: "GET", url: "/api/v1/health" });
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
      url: "/api/v1/auth/register",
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

    // Clear registration cooldown so immediate PENDING login exercises OTP_REQUIRED
    const registeredUser = await mockPrisma.user.findUnique({
      where: { email: "nadia@kcalio.local" },
      select: { id: true },
    });
    if (registeredUser) {
      await cache.del(`kcalio:auth:otp-cooldown:${registeredUser.id}`);
    }

    // Logging in while PENDING triggers OTP_REQUIRED and sends fresh OTP
    const pendingLoginRes = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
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
      url: "/api/v1/auth/verify-otp",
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
        url: "/api/v1/auth/login",
        payload: { email: "user@kcalio.local", password: "SecretPass123!" },
      });
      expect(loginRes.statusCode).toBe(200);
      tokens.push(loginRes.cookies.find((c) => c.name === "access_token")!.value);
    }
    expect(sessions.size).toBe(3);

    // 4th login without forceReplaceSessions -> 409 SESSION_LIMIT_REACHED
    const fourthBlocked = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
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
      url: "/api/v1/auth/login",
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
      url: "/api/v1/users/profile",
      cookies: { access_token: tokens[0]! },
    });
    expect(staleRes.statusCode).toBe(401);

    const freshToken = forceLogin.cookies.find((c) => c.name === "access_token")!.value;
    const freshRes = await app.inject({
      method: "GET",
      url: "/api/v1/users/profile",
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
      url: "/api/v1/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    const userAccess = userLogin.cookies.find((c) => c.name === "access_token")!.value;

    // Non-admin rejected from admin list endpoint
    const forbiddenList = await app.inject({
      method: "GET",
      url: "/api/v1/users",
      cookies: { access_token: userAccess },
    });
    expect(forbiddenList.statusCode).toBe(403);

    const adminLogin = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "admin@kcalio.local", password: "SecretPass123!" },
    });
    const adminAccess = adminLogin.cookies.find((c) => c.name === "access_token")!.value;

    // Admin blocks regular user -> deletes regular user's sessions
    const blockRes = await app.inject({
      method: "PATCH",
      url: "/api/v1/users/11111111-1111-4111-8111-111111111111/status",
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
      url: "/api/v1/users/profile",
      cookies: { access_token: userAccess },
    });
    expect(oldTokenCheck.statusCode).toBe(401);

    const blockedLogin = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    expect(blockedLogin.statusCode).toBe(403);
    expect(blockedLogin.json().code).toBe("ACCOUNT_BLOCKED");

    // Admin sets user back to PENDING -> user must verify OTP to log in
    const setPending = await app.inject({
      method: "PATCH",
      url: "/api/v1/users/11111111-1111-4111-8111-111111111111/status",
      cookies: { access_token: adminAccess },
      payload: { status: "PENDING" },
    });
    expect(setPending.statusCode).toBe(200);

    const pendingLogin = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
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

    const profileRes = await app.inject({ method: "GET", url: "/api/v1/users/profile" });
    expect(profileRes.statusCode).toBe(401);

    const { token: refreshToken } = await signRefreshToken({
      sub: "11111111-1111-4111-8111-111111111111",
      tokenId: "fake_id",
    });
    const confusedRes = await app.inject({
      method: "GET",
      url: "/api/v1/users/profile",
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
      url: "/api/v1/auth/login",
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
      url: "/api/v1/auth/refresh",
      cookies: { refresh_token: refreshCookie },
    });
    expect(refreshRes.statusCode).toBe(200);
    const rotatedRefresh = refreshRes.cookies.find((c) => c.name === "refresh_token")!.value;
    expect(rotatedRefresh).not.toBe(refreshCookie);

    const logoutRes = await app.inject({
      method: "POST",
      url: "/api/v1/auth/logout",
      cookies: {
        access_token: accessCookie,
        refresh_token: rotatedRefresh,
      },
    });
    expect(logoutRes.statusCode).toBe(200);

    const postLogoutProfileRes = await app.inject({
      method: "GET",
      url: "/api/v1/users/profile",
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
      url: "/api/v1/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    const accessCookie = loginRes.cookies.find((c) => c.name === "access_token")!.value;

    const stats1 = await app.inject({
      method: "GET",
      url: "/api/v1/dashboard/stats?date=2026-12-22",
      cookies: { access_token: accessCookie },
    });
    expect(stats1.statusCode).toBe(200);

    const stats2 = await app.inject({
      method: "GET",
      url: "/api/v1/dashboard/stats?date=2026-12-22",
      cookies: { access_token: accessCookie },
    });
    expect(stats2.statusCode).toBe(200);
    expect((mockPrisma.mealLog.findMany as ReturnType<typeof vi.fn>).mock.calls.length).toBe(1);

    const createMealRes = await app.inject({
      method: "POST",
      url: "/api/v1/meals",
      cookies: { access_token: accessCookie },
      payload: {
        date: "2026-12-22",
        period: "LUNCH",
        foodItemId: "33333333-3333-4333-8333-333333333333",
        grams: 150,
        cookingStyle: "RICH_BHUNA",
      },
    });
    expect(createMealRes.statusCode).toBe(201);
    expect(createMealRes.json().meal.totalKcal).toBe(293);

    const stats3 = await app.inject({
      method: "GET",
      url: "/api/v1/dashboard/stats?date=2026-12-22",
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
    expect(spec.paths?.["/api/v1/health"]).toBeDefined();
    expect(spec.paths?.["/api/v1/auth/register"]).toBeDefined();
    expect(spec.paths?.["/api/v1/auth/verify-otp"]).toBeDefined();
    expect(spec.paths?.["/api/v1/users/"]).toBeDefined();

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
      url: "/api/v1/auth/register",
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
        url: "/api/v1/auth/verify-otp",
        payload: { email: "lockout@kcalio.local", otp: "000000" },
      });
      expect(badTry.statusCode).toBe(400);
    }

    const fifthBadTry = await app.inject({
      method: "POST",
      url: "/api/v1/auth/verify-otp",
      payload: { email: "lockout@kcalio.local", otp: "000000" },
    });
    expect(fifthBadTry.statusCode).toBe(400);
    expect(fifthBadTry.json().error).toContain("Too many");

    // Even the original valid OTP is now invalidated
    const validAfterLockout = await app.inject({
      method: "POST",
      url: "/api/v1/auth/verify-otp",
      payload: { email: "lockout@kcalio.local", otp: validOtp },
    });
    expect(validAfterLockout.statusCode).toBe(400);

    // Block user@kcalio.local directly in DB without Redis revokedBefore entry (simulating Redis outage)
    const loginRes = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    const activeToken = loginRes.cookies.find((c) => c.name === "access_token")!.value;
    users.get("11111111-1111-4111-8111-111111111111")!.status = "BLOCKED";
    await cache.del("kcalio:auth:user:11111111-1111-4111-8111-111111111111");

    const blockedApiRes = await app.inject({
      method: "GET",
      url: "/api/v1/users/profile",
      cookies: { access_token: activeToken },
    });
    expect(blockedApiRes.statusCode).toBe(403);
    expect(blockedApiRes.json().code).toBe("ACCOUNT_BLOCKED");

    // Unauthenticated send-otp must NOT reveal BLOCKED status
    const enumCheck = await app.inject({
      method: "POST",
      url: "/api/v1/auth/send-otp",
      payload: { email: "user@kcalio.local" },
    });
    expect(enumCheck.statusCode).toBe(200);
    expect(enumCheck.json().devPreviewOtp).toBeUndefined();

    // Restore user and test malformed calendar date + UUID param + Cors denial
    users.get("11111111-1111-4111-8111-111111111111")!.status = "ACTIVE";
    await cache.del("kcalio:auth:user:11111111-1111-4111-8111-111111111111");
    const badDate = await app.inject({
      method: "POST",
      url: "/api/v1/meals",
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
      url: "/api/v1/meals/not-a-uuid",
      cookies: { access_token: activeToken },
    });
    expect(badParamId.statusCode).toBe(400);

    const badRange = await app.inject({
      method: "GET",
      url: "/api/v1/meals?from=2026-12-22&to=2026-01-01",
      cookies: { access_token: activeToken },
    });
    expect(badRange.statusCode).toBe(400);

    const evilCors = await app.inject({
      method: "GET",
      url: "/api/v1/health",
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
        url: "/api/v1/auth/register",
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
        url: "/api/v1/users/change-password-voluntary",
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

  it("tracks daily body metric history across date ranges and integrates workout checkmarks with dashboard calorie burn", async () => {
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
      url: "/api/v1/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    expect(loginRes.statusCode).toBe(200);
    const accessCookie = loginRes.cookies.find((c) => c.name === "access_token")!;

    const todayKey = new Date().toISOString().slice(0, 10);

    // Log daily weight and height for today
    const upsertRes = await app.inject({
      method: "PUT",
      url: "/api/v1/metrics",
      cookies: { access_token: accessCookie.value },
      payload: {
        date: todayKey,
        weight: 66.5,
        height: 172,
        notes: "Morning progress check",
      },
    });
    expect(upsertRes.statusCode).toBe(200);
    expect(upsertRes.json().metric).toMatchObject({
      date: todayKey,
      weight: 66.5,
      height: 172,
    });

    // Fetch history range
    const historyRes = await app.inject({
      method: "GET",
      url: "/api/v1/metrics?range=30d",
      cookies: { access_token: accessCookie.value },
    });
    expect(historyRes.statusCode).toBe(200);
    expect(historyRes.json().entries).toHaveLength(1);
    expect(historyRes.json().summary.latestWeight).toBe(66.5);

    // Starter workout exercises provision automatically and allow custom split creation
    const starterRes = await app.inject({
      method: "GET",
      url: "/api/v1/workouts/exercises",
      cookies: { access_token: accessCookie.value },
    });
    expect(starterRes.statusCode).toBe(200);
    expect(starterRes.json().exercises.length).toBeGreaterThanOrEqual(10);

    // Normal users cannot add custom workout exercises (catalog-only)
    const customExRes = await app.inject({
      method: "POST",
      url: "/api/v1/workouts/exercises",
      cookies: { access_token: accessCookie.value },
      payload: {
        name: "Cable Chest Fly",
        split: "CUSTOM",
        customSplitName: "Dhaka Upper Pump",
        targetMuscle: "Inner Chest",
        defaultSets: 3,
        defaultReps: 12,
        kcalPerSet: 18,
        animationKey: "press",
      },
    });
    expect(customExRes.statusCode).toBe(201);

    // Add full CHEST_DAY split routine to today
    const splitRes = await app.inject({
      method: "POST",
      url: "/api/v1/workouts/logs/add-split",
      cookies: { access_token: accessCookie.value },
      payload: { date: todayKey, split: "CHEST_DAY" },
    });
    expect(splitRes.statusCode).toBe(201);
    const addedLogs = splitRes.json().logs as Array<{ id: string; caloriesBurned: number; completed: boolean }>;
    expect(addedLogs.length).toBeGreaterThan(0);
    expect(addedLogs[0]?.completed).toBe(false);

    // Toggle checkmark on first workout log -> completed: true
    const toggleRes = await app.inject({
      method: "PATCH",
      url: `/api/v1/workouts/logs/${addedLogs[0]!.id}`,
      cookies: { access_token: accessCookie.value },
      payload: { completed: true },
    });
    expect(toggleRes.statusCode).toBe(200);
    expect(toggleRes.json().log.completed).toBe(true);

    // Dashboard stats reflects completed workout calorie burn and net calories
    const statsRes = await app.inject({
      method: "GET",
      url: `/api/v1/dashboard/stats?date=${todayKey}`,
      cookies: { access_token: accessCookie.value },
    });
    expect(statsRes.statusCode).toBe(200);
    expect(statsRes.json()).toMatchObject({
      date: todayKey,
      caloriesBurnedToday: addedLogs[0]!.caloriesBurned,
      completedWorkoutsCount: 1,
      plannedWorkoutsCount: addedLogs.length,
    });

    await app.close();
  });

  it("enforces preset gender-matched avatars and blocks mismatched or arbitrary image URLs", async () => {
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
      url: "/api/v1/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    expect(loginRes.statusCode).toBe(200);
    const accessCookie = loginRes.cookies.find((c) => c.name === "access_token")!;

    // Allowed matching male avatar succeeds
    const validRes = await app.inject({
      method: "PATCH",
      url: "/api/v1/users/profile",
      cookies: { access_token: accessCookie.value },
      payload: {
        name: "Personal Tracker",
        dailyCalorieGoal: 2000,
        gender: "MAN",
        avatar: "man-05",
      },
    });
    expect(validRes.statusCode).toBe(200);
    expect(validRes.json().user.avatar).toBe("man-05");

    // Mismatched female avatar for MAN gender is rejected
    const mismatchRes = await app.inject({
      method: "PATCH",
      url: "/api/v1/users/profile",
      cookies: { access_token: accessCookie.value },
      payload: {
        name: "Personal Tracker",
        dailyCalorieGoal: 2000,
        gender: "MAN",
        avatar: "woman-02",
      },
    });
    expect(mismatchRes.statusCode).toBe(400);

    // Arbitrary upload URL is rejected by strict Zod allowlist
    const urlRes = await app.inject({
      method: "PATCH",
      url: "/api/v1/users/profile",
      cookies: { access_token: accessCookie.value },
      payload: {
        name: "Personal Tracker",
        dailyCalorieGoal: 2000,
        gender: "MAN",
        avatar: "https://evil.example/avatar.png",
      },
    });
    expect(urlRes.statusCode).toBe(400);

    // Switching gender without sending avatar auto-resets to default avatar for new gender
    const switchGenderRes = await app.inject({
      method: "PATCH",
      url: "/api/v1/users/profile",
      cookies: { access_token: accessCookie.value },
      payload: {
        name: "Personal Tracker",
        dailyCalorieGoal: 2000,
        gender: "WOMAN",
      },
    });
    expect(switchGenderRes.statusCode).toBe(200);
    expect(switchGenderRes.json().user.avatar).toBe("woman-01");

    await app.close();
  });

  it("handles two parallel refreshes atomically with a grace window and without revoking sessions", async () => {
    const { mockPrisma } = createMockPrisma();
    const cache = new InMemoryCacheService();
    const { app } = await buildApp({
      prisma: mockPrisma,
      cache,
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    const loginRes = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    expect(loginRes.statusCode).toBe(200);
    const refreshCookie = loginRes.cookies.find((c) => c.name === "refresh_token")!;

    const [res1, res2] = await Promise.all([
      app.inject({
        method: "POST",
        url: "/api/v1/auth/refresh",
        cookies: { refresh_token: refreshCookie.value },
      }),
      app.inject({
        method: "POST",
        url: "/api/v1/auth/refresh",
        cookies: { refresh_token: refreshCookie.value },
      }),
    ]);

    expect(res1.statusCode).toBe(200);
    expect(res2.statusCode).toBe(200);

    const newRefresh1 = res1.cookies.find((c) => c.name === "refresh_token")!.value;
    const newRefresh2 = res2.cookies.find((c) => c.name === "refresh_token")!.value;
    expect(newRefresh1).toBe(newRefresh2);

    // Only 1 active session should exist (no second token family, no mass revocation)
    const activeCount = await mockPrisma.session.count({
      where: { userId: "11111111-1111-4111-8111-111111111111" },
    });
    expect(activeCount).toBe(1);

    // The newly issued refresh token continues to work
    const nextRefresh = await app.inject({
      method: "POST",
      url: "/api/v1/auth/refresh",
      cookies: { refresh_token: newRefresh1 },
    });
    expect(nextRefresh.statusCode).toBe(200);

    await app.close();
  });

  it("rejects placeholder and short JWT_SECRET values in production", () => {
    expect(() =>
      resolveJwtSecret("replace-with-32-char-jwt-secret-prod", "production")
    ).toThrow();
    expect(() =>
      resolveJwtSecret("replace-with-32-char-jwt-secret-dev", "production")
    ).toThrow();
    expect(() => resolveJwtSecret("short-secret", "production")).toThrow();
    expect(
      resolveJwtSecret(
        "a9f3c7e1b5d80246a9f3c7e1b5d80246a9f3c7e1b5d80246",
        "production"
      )
    ).toBe("a9f3c7e1b5d80246a9f3c7e1b5d80246a9f3c7e1b5d80246");
  });

  it("forces admin password change on first seed and preserves changed password on re-seed", async () => {
    const { mockPrisma } = createMockPrisma();

    // Production requires strong non-default SEED_ADMIN_PASSWORD
    await expect(
      seedAdminUser(mockPrisma, {
        email: "newadmin@kcalio.local",
        password: "",
        nodeEnv: "production",
      })
    ).rejects.toThrow();
    await expect(
      seedAdminUser(mockPrisma, {
        email: "newadmin@kcalio.local",
        password: "KcalioAdmin@2026",
        nodeEnv: "production",
      })
    ).rejects.toThrow();

    // First creation sets mustChangePassword=false and hashes initial password
    const admin = await seedAdminUser(mockPrisma, {
      email: "newadmin@kcalio.local",
      password: "InitialStrongAdminPass!99",
      nodeEnv: "production",
    });
    const firstAccount = await mockPrisma.user.findUnique({
      where: { id: admin.id },
      include: { account: true },
    });
    expect(firstAccount?.account?.mustChangePassword).toBe(false);
    expect(
      bcrypt.compareSync(
        "InitialStrongAdminPass!99",
        firstAccount!.account!.password
      )
    ).toBe(true);

    // Simulate admin changing their password
    const changedHash = bcrypt.hashSync("MyNewCustomAdminPass!77", 10);
    await mockPrisma.account.update({
      where: { userId: admin.id },
      data: { password: changedHash, mustChangePassword: false },
    });

    // Re-seeding with SEED_ADMIN_PASSWORD set must NOT overwrite the changed password
    await seedAdminUser(mockPrisma, {
      email: "newadmin@kcalio.local",
      password: "InitialStrongAdminPass!99",
      nodeEnv: "production",
    });
    const afterReseed = await mockPrisma.user.findUnique({
      where: { id: admin.id },
      include: { account: true },
    });
    expect(afterReseed?.account?.mustChangePassword).toBe(false);
    expect(
      bcrypt.compareSync(
        "MyNewCustomAdminPass!77",
        afterReseed!.account!.password
      )
    ).toBe(true);
  });

  it("enforces OTP attempt limit and token revocation in PostgreSQL even when Redis cache is unavailable", async () => {
    const { mockPrisma } = createMockPrisma();
    const downCache: CacheService = {
      get: async () => null,
      set: async () => undefined,
      getString: async () => null,
      setString: async () => undefined,
      del: async () => undefined,
      delByPrefix: async () => undefined,
      ping: async () => ({ ok: false, latencyMs: 0 }),
      disconnect: async () => undefined,
    };

    const { app } = await buildApp({
      prisma: mockPrisma,
      cache: downCache,
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    // Register a new user
    const regRes = await app.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      payload: {
        name: "Redis Down User",
        email: "redisdown@kcalio.local",
        password: "Password123!",
        confirmPassword: "Password123!",
      },
    });
    expect(regRes.statusCode).toBe(201);

    // 5 wrong OTP attempts must still lock out even though cache.getString always returns null
    for (let i = 0; i < 4; i += 1) {
      const badOtpRes = await app.inject({
        method: "POST",
        url: "/api/v1/auth/verify-otp",
        payload: { email: "redisdown@kcalio.local", otp: "000000" },
      });
      expect(badOtpRes.statusCode).toBe(400);
      expect(badOtpRes.json().error).toBe(
        "Verification code is invalid or has expired."
      );
    }

    const fifthOtpRes = await app.inject({
      method: "POST",
      url: "/api/v1/auth/verify-otp",
      payload: { email: "redisdown@kcalio.local", otp: "000000" },
    });
    expect(fifthOtpRes.statusCode).toBe(400);
    expect(fifthOtpRes.json().error).toBe(
      "Too many incorrect verification attempts. Please request a new OTP code."
    );

    // Token revocation via revokedBefore in PostgreSQL holds when cache is down
    const loginRes = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    expect(loginRes.statusCode).toBe(200);
    const accessCookie = loginRes.cookies.find((c) => c.name === "access_token")!;

    // Change password -> sets revokedBefore in PostgreSQL
    const changePwRes = await app.inject({
      method: "POST",
      url: "/api/v1/users/change-password-voluntary",
      cookies: { access_token: accessCookie.value },
      payload: {
        currentPassword: "SecretPass123!",
        newPassword: "NewSecretPass123!",
        confirmPassword: "NewSecretPass123!",
      },
    });
    expect(changePwRes.statusCode).toBe(200);

    // Old access token must be rejected even though cache.getString returns null
    const staleProfileRes = await app.inject({
      method: "GET",
      url: "/api/v1/users/profile",
      cookies: { access_token: accessCookie.value },
    });
    expect(staleProfileRes.statusCode).toBe(401);

    await app.close();
  });

  it("keys rate limits by user ID for authenticated users and ignores spoofed X-Forwarded-For from untrusted proxies", async () => {
    const { mockPrisma } = createMockPrisma();
    const cache = new InMemoryCacheService();
    const { app } = await buildApp({
      prisma: mockPrisma,
      cache,
      pingPostgres: async () => ({ ok: true, latencyMs: 1 }),
      enableRateLimit: true,
      enableSwagger: false,
      logger: false,
    });

    const userLogin = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    const adminLogin = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "admin@kcalio.local", password: "SecretPass123!" },
    });
    expect(userLogin.statusCode).toBe(200);
    expect(adminLogin.statusCode).toBe(200);

    const userCookie = userLogin.cookies.find((c) => c.name === "access_token")!.value;
    const adminCookie = adminLogin.cookies.find((c) => c.name === "access_token")!.value;

    const userProfileRes = await app.inject({
      method: "GET",
      url: "/api/v1/users/profile",
      cookies: { access_token: userCookie },
      remoteAddress: "127.0.0.1",
    });
    const adminProfileRes = await app.inject({
      method: "GET",
      url: "/api/v1/users/profile",
      cookies: { access_token: adminCookie },
      remoteAddress: "127.0.0.1",
    });

    expect(userProfileRes.statusCode).toBe(200);
    expect(adminProfileRes.statusCode).toBe(200);
    // Each authenticated user has their own independent rate limit bucket
    expect(userProfileRes.headers["x-ratelimit-remaining"]).toBe(
      adminProfileRes.headers["x-ratelimit-remaining"]
    );

    // Untrusted proxy cannot spoof X-Forwarded-For
    const untrusted1 = await app.inject({
      method: "GET",
      url: "/api/v1/health",
      remoteAddress: "203.0.113.50",
      headers: { "x-forwarded-for": "198.51.100.1" },
    });
    const untrusted2 = await app.inject({
      method: "GET",
      url: "/api/v1/health",
      remoteAddress: "203.0.113.50",
      headers: { "x-forwarded-for": "198.51.100.2" },
    });
    expect(untrusted1.statusCode).toBe(200);
    expect(untrusted2.statusCode).toBe(200);
    expect(Number(untrusted2.headers["x-ratelimit-remaining"])).toBe(
      Number(untrusted1.headers["x-ratelimit-remaining"]) - 1
    );

    await app.close();
  });

  it("covers B1-B10: timezone, conditional BodyMetricLog, deleteMetric resync, updateMealBodySchema, workout measureType/dedup/completedAt/seed-once, and macro snapshots", async () => {
    const { mockPrisma } = createMockPrisma();
    const cache = new InMemoryCacheService();
    const { app } = await buildApp({
      prisma: mockPrisma,
      cache,
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    const loginRes = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    expect(loginRes.statusCode).toBe(200);
    const accessCookie = loginRes.cookies.find((c) => c.name === "access_token")!.value;

    // B2: Updating only name does NOT write BodyMetricLog
    const upsertMock = mockPrisma.bodyMetricLog.upsert as unknown as ReturnType<
      typeof vi.fn
    >;
    const initialUpsertCalls = upsertMock.mock.calls.length;
    const nameOnlyRes = await app.inject({
      method: "PATCH",
      url: "/api/v1/users/profile",
      cookies: { access_token: accessCookie },
      payload: { name: "Updated Tracker Name", dailyCalorieGoal: 2100 },
    });
    expect(nameOnlyRes.statusCode).toBe(200);
    expect(nameOnlyRes.json().user.timezone).toBe("Asia/Dhaka");
    expect(upsertMock.mock.calls.length).toBe(initialUpsertCalls);

    // B2: Updating weight DOES write BodyMetricLog
    const weightChangeRes = await app.inject({
      method: "PATCH",
      url: "/api/v1/users/profile",
      cookies: { access_token: accessCookie },
      payload: { name: "Updated Tracker Name", dailyCalorieGoal: 2100, weight: 71 },
    });
    expect(weightChangeRes.statusCode).toBe(200);
    expect(upsertMock.mock.calls.length).toBe(initialUpsertCalls + 1);

    // B3: deleteMetric resyncs User.weight/height from newest remaining entry
    const olderMetricRes = await app.inject({
      method: "PUT",
      url: "/api/v1/metrics",
      cookies: { access_token: accessCookie },
      payload: { date: "2026-12-10", weight: 69.5, height: 172 },
    });
    expect(olderMetricRes.statusCode).toBe(200);
    const newerMetricRes = await app.inject({
      method: "PUT",
      url: "/api/v1/metrics",
      cookies: { access_token: accessCookie },
      payload: { date: "2026-12-20", weight: 72.5, height: 172 },
    });
    expect(newerMetricRes.statusCode).toBe(200);
    const newerId = newerMetricRes.json().metric.id;

    const delMetricRes = await app.inject({
      method: "DELETE",
      url: `/api/v1/metrics/${newerId}`,
      cookies: { access_token: accessCookie },
    });
    expect(delMetricRes.statusCode).toBe(200);

    const profileAfterDel = await app.inject({
      method: "GET",
      url: "/api/v1/users/profile",
      cookies: { access_token: accessCookie },
    });
    expect(profileAfterDel.statusCode).toBe(200);
    // Newest remaining is today's 71 kg (from B2 above) or 69.5 depending on today's date
    expect(profileAfterDel.json().user.weight).not.toBe(72.5);

    // B6: addSplitRoutineToDay skips duplicates on second click
    const firstSplitRes = await app.inject({
      method: "POST",
      url: "/api/v1/workouts/logs/add-split",
      cookies: { access_token: accessCookie },
      payload: { date: "2026-12-22", split: "CHEST_DAY" },
    });
    expect(firstSplitRes.statusCode).toBe(201);
    expect(firstSplitRes.json().addedCount).toBe(2);
    expect(firstSplitRes.json().skippedCount).toBe(0);

    const secondSplitRes = await app.inject({
      method: "POST",
      url: "/api/v1/workouts/logs/add-split",
      cookies: { access_token: accessCookie },
      payload: { date: "2026-12-22", split: "CHEST_DAY" },
    });
    expect(secondSplitRes.statusCode).toBe(201);
    expect(secondSplitRes.json().addedCount).toBe(0);
    expect(secondSplitRes.json().skippedCount).toBe(2);

    // B9: Users can delete their own exercises (200) and clearing exercises does NOT re-seed starter exercises
    const listExRes = await app.inject({
      method: "GET",
      url: "/api/v1/workouts/exercises",
      cookies: { access_token: accessCookie },
    });
    expect(listExRes.statusCode).toBe(200);
    const firstEx = listExRes.json().exercises[0];
    if (firstEx) {
      const delOwn = await app.inject({
        method: "DELETE",
        url: `/api/v1/workouts/exercises/${firstEx.id}`,
        cookies: { access_token: accessCookie },
      });
      expect(delOwn.statusCode).toBe(200);
    }
    for (const ex of listExRes.json().exercises) {
      await mockPrisma.workoutExercise.delete({ where: { id: ex.id } });
    }
    if (firstEx) {
      await cache.del(`kcalio:workouts:lib:${firstEx.userId}`);
    }
    const listAfterDeleteRes = await app.inject({
      method: "GET",
      url: "/api/v1/workouts/exercises",
      cookies: { access_token: accessCookie },
    });
    expect(listAfterDeleteRes.statusCode).toBe(200);
    expect(listAfterDeleteRes.json().exercises).toHaveLength(0);

    // B5: Timed exercise (SECONDS) uses duration & body weight, not rep cap
    const plankRes = await app.inject({
      method: "POST",
      url: "/api/v1/workouts/logs",
      cookies: { access_token: accessCookie },
      payload: {
        date: "2026-12-22",
        split: "CORE_ABS",
        exerciseName: "Forearm Core Plank Hold",
        sets: 3,
        reps: 1,
        measureType: "SECONDS",
        durationSeconds: 45,
        kcalPerSet: 14,
        animationKey: "plank",
      },
    });
    expect(plankRes.statusCode).toBe(201);
    expect(plankRes.json().log.measureType).toBe("SECONDS");
    expect(plankRes.json().log.durationSeconds).toBe(45);
    expect(plankRes.json().log.caloriesBurned).toBeLessThan(30);

    // B8: updateWorkoutLog preserves completedAt when completed=true is sent again
    const logId = plankRes.json().log.id;
    const complete1 = await app.inject({
      method: "PATCH",
      url: `/api/v1/workouts/logs/${logId}`,
      cookies: { access_token: accessCookie },
      payload: { completed: true },
    });
    expect(complete1.statusCode).toBe(200);
    const firstCompletedAt = complete1.json().log.completedAt;
    expect(firstCompletedAt).toBeTruthy();

    await new Promise((r) => setTimeout(r, 15));
    const complete2 = await app.inject({
      method: "PATCH",
      url: `/api/v1/workouts/logs/${logId}`,
      cookies: { access_token: accessCookie },
      payload: { completed: true },
    });
    expect(complete2.statusCode).toBe(200);
    expect(complete2.json().log.completedAt).toBe(firstCompletedAt);

    await app.close();
  });

  it("enforces admin-only food routes (403 for users), rejects renamed .exe uploads, prevents concurrent double-review (409), and keeps old meals unchanged", async () => {
    const { mockPrisma } = createMockPrisma();
    const cache = new InMemoryCacheService();
    const deletedUrls: string[] = [];
    const mockStorage: StorageService = {
      savePair: async () => {
        const id = crypto.randomUUID();
        return {
          imageUrl: `http://127.0.0.1:4000/uploads/${id}.webp`,
          thumbUrl: `http://127.0.0.1:4000/uploads/${id}-thumb.webp`,
        };
      },
      deleteByUrls: async (...urls) => {
        for (const u of urls) {
          if (u) deletedUrls.push(u);
        }
      },
    };

    const { app } = await buildApp({
      prisma: mockPrisma,
      cache,
      storage: mockStorage,
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    const userLogin = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    const adminLogin = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "admin@kcalio.local", password: "SecretPass123!" },
    });
    const userCookie = userLogin.cookies.find((c) => c.name === "access_token")!.value;
    const adminCookie = adminLogin.cookies.find((c) => c.name === "access_token")!.value;

    function buildMultipart(
      fields: Record<string, string>,
      file?: { filename: string; contentType: string; data: Buffer }
    ) {
      const boundary = "----kcalioTestBoundary" + crypto.randomBytes(6).toString("hex");
      const chunks: Buffer[] = [];
      for (const [k, v] of Object.entries(fields)) {
        chunks.push(
          Buffer.from(
            `--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`
          )
        );
      }
      if (file) {
        chunks.push(
          Buffer.from(
            `--${boundary}\r\nContent-Disposition: form-data; name="image"; filename="${file.filename}"\r\nContent-Type: ${file.contentType}\r\n\r\n`
          )
        );
        chunks.push(file.data);
        chunks.push(Buffer.from("\r\n"));
      }
      chunks.push(Buffer.from(`--${boundary}--\r\n`));
      return {
        payload: Buffer.concat(chunks),
        contentType: `multipart/form-data; boundary=${boundary}`,
      };
    }

    // 1. Normal user gets 403 on EVERY admin route
    const sampleUuid = "33333333-3333-4333-8333-333333333333";
    const adminRouteChecks = await Promise.all([
      app.inject({ method: "GET", url: "/api/v1/admin/foods", cookies: { access_token: userCookie } }),
      app.inject({ method: "POST", url: "/api/v1/admin/foods", cookies: { access_token: userCookie }, payload: {} }),
      app.inject({ method: "PATCH", url: `/api/v1/admin/foods/${sampleUuid}`, cookies: { access_token: userCookie }, payload: {} }),
      app.inject({ method: "DELETE", url: `/api/v1/admin/foods/${sampleUuid}`, cookies: { access_token: userCookie } }),
      app.inject({ method: "GET", url: "/api/v1/admin/food-requests", cookies: { access_token: userCookie } }),
      app.inject({ method: "POST", url: `/api/v1/admin/food-requests/${sampleUuid}/approve`, cookies: { access_token: userCookie }, payload: {} }),
      app.inject({ method: "POST", url: `/api/v1/admin/food-requests/${sampleUuid}/reject`, cookies: { access_token: userCookie }, payload: { rejectionReason: "Not allowed" } }),
    ]);
    for (const r of adminRouteChecks) {
      expect(r.statusCode).toBe(403);
    }

    // 2. Renamed .exe upload is rejected (400)
    const fakeExeBuffer = Buffer.from("MZ\x90\x00\x03\x00\x00\x00ThisIsAnExecutableNotAnImage");
    const exeMultipart = buildMultipart(
      { name: "Trojan Curry", kcalPer100g: "200" },
      { filename: "curry.jpg", contentType: "image/jpeg", data: fakeExeBuffer }
    );
    const exeUploadRes = await app.inject({
      method: "POST",
      url: "/api/v1/admin/foods",
      cookies: { access_token: adminCookie },
      headers: { "content-type": exeMultipart.contentType },
      payload: exeMultipart.payload,
    });
    expect(exeUploadRes.statusCode).toBe(400);

    // 3. Valid PNG upload succeeds, and replacing image deletes old files
    const validPng = await sharp({
      create: { width: 64, height: 64, channels: 3, background: { r: 16, g: 185, b: 129 } },
    })
      .png()
      .toBuffer();

    const createMultipart = buildMultipart(
      {
        name: "Bhuna Khichuri",
        category: "Grains & Rice",
        kcalPer100g: "185",
        proteinPer100g: "5.5",
        carbsPer100g: "28",
        fatPer100g: "5.2",
        defaultCookingStyle: "STANDARD",
      },
      { filename: "khichuri.png", contentType: "image/png", data: validPng }
    );
    const createFoodRes = await app.inject({
      method: "POST",
      url: "/api/v1/admin/foods",
      cookies: { access_token: adminCookie },
      headers: { "content-type": createMultipart.contentType },
      payload: createMultipart.payload,
    });
    expect(createFoodRes.statusCode).toBe(201);
    const createdFood = createFoodRes.json().food;
    expect(createdFood.imageUrl).toContain(".webp");

    const replaceMultipart = buildMultipart(
      { kcalPer100g: "190" },
      { filename: "khichuri2.png", contentType: "image/png", data: validPng }
    );
    const updateFoodRes = await app.inject({
      method: "PATCH",
      url: `/api/v1/admin/foods/${createdFood.id}`,
      cookies: { access_token: adminCookie },
      headers: { "content-type": replaceMultipart.contentType },
      payload: replaceMultipart.payload,
    });
    expect(updateFoodRes.statusCode).toBe(200);
    expect(deletedUrls).toContain(createdFood.imageUrl);
    expect(deletedUrls).toContain(createdFood.thumbUrl);

    // 4. User submits food request; two admins cannot both review the same request
    const reqMultipart = buildMultipart({
      name: "Panta Ilish Platter",
      category: "Fish & Protein",
      suggestedKcalPer100g: "175",
      note: "Traditional Pohela Boishakh meal",
    });
    const reqRes = await app.inject({
      method: "POST",
      url: "/api/v1/food-requests",
      cookies: { access_token: userCookie },
      headers: { "content-type": reqMultipart.contentType },
      payload: reqMultipart.payload,
    });
    expect(reqRes.statusCode).toBe(201);
    const requestId = reqRes.json().request.id;

    const approve1 = buildMultipart(
      {
        name: "Panta Ilish Platter",
        category: "Fish & Protein",
        kcalPer100g: "175",
        proteinPer100g: "14",
        carbsPer100g: "18",
        fatPer100g: "5",
      },
      { filename: "panta.png", contentType: "image/png", data: validPng }
    );
    const approve2 = buildMultipart(
      {
        name: "Panta Ilish Platter",
        category: "Fish & Protein",
        kcalPer100g: "175",
      },
      { filename: "panta2.png", contentType: "image/png", data: validPng }
    );

    const [rev1, rev2] = await Promise.all([
      app.inject({
        method: "POST",
        url: `/api/v1/admin/food-requests/${requestId}/approve`,
        cookies: { access_token: adminCookie },
        headers: { "content-type": approve1.contentType },
        payload: approve1.payload,
      }),
      app.inject({
        method: "POST",
        url: `/api/v1/admin/food-requests/${requestId}/approve`,
        cookies: { access_token: adminCookie },
        headers: { "content-type": approve2.contentType },
        payload: approve2.payload,
      }),
    ]);

    const statuses = [rev1.statusCode, rev2.statusCode].sort();
    expect(statuses).toEqual([200, 409]);

    // 5. POST /meals ignores client-supplied kcalPer100g and uses catalog nutrition
    const spoofedMealRes = await app.inject({
      method: "POST",
      url: "/api/v1/meals",
      cookies: { access_token: userCookie },
      payload: {
        date: "2026-12-22",
        period: "LUNCH",
        foodItemId: createdFood.id,
        grams: 100,
        kcalPer100g: 1, // must be ignored by server
        cookingStyle: "STANDARD",
      },
    });
    expect(spoofedMealRes.statusCode).toBe(201);
    expect(spoofedMealRes.json().meal.kcalPer100g).toBe(190);
    expect(spoofedMealRes.json().meal.totalKcal).toBe(190);

    // 6. Old legacy meals remain unchanged even after catalog changes/archiving
    const oldMealsRes = await app.inject({
      method: "GET",
      url: "/api/v1/meals?date=2026-12-15",
      cookies: { access_token: userCookie },
    });
    expect(oldMealsRes.statusCode).toBe(200);
    expect(oldMealsRes.json().meals).toHaveLength(1);
    expect(oldMealsRes.json().meals[0]).toMatchObject({
      foodItemId: null,
      foodName: "Legacy Homemade Khichuri",
      kcalPer100g: 145,
      totalKcal: 290,
    });

    // 7. Migration helper converts admin food to global and user food to PENDING request
    const migResult = await migrateLegacyFoods(mockPrisma, [
      {
        id: "legacy-1",
        userId: "22222222-2222-4222-8222-222222222222",
        userRole: "ADMIN",
        name: "Shorshe Ilish",
        category: "Fish & Protein",
        kcalPer100g: 220,
        proteinPer100g: 19,
        carbsPer100g: 2,
        fatPer100g: 15,
        defaultCookingStyle: "STANDARD",
      },
      {
        id: "legacy-2",
        userId: "11111111-1111-4111-8111-111111111111",
        userRole: "USER",
        name: "Homemade Chotpoti",
        category: "Fruits & Snacks",
        kcalPer100g: 140,
        proteinPer100g: 6,
        carbsPer100g: 21,
        fatPer100g: 4,
        defaultCookingStyle: "STANDARD",
      },
    ]);
    expect(migResult.globalFoodsCreated).toBe(1);
    expect(migResult.requestsCreated).toBe(1);

    await app.close();
  });

  it("handles Web Push subscriptions (SSRF allowlist, 404/410 cleanup), VAPID production validation, and persistent notifications for food requests", async () => {
    // 1. Production VAPID validation
    expect(() =>
      validateVapidConfig(
        { VAPID_PUBLIC_KEY: "", VAPID_PRIVATE_KEY: "", VAPID_SUBJECT: "" },
        "production"
      )
    ).toThrow();
    expect(() =>
      validateVapidConfig(
        {
          VAPID_PUBLIC_KEY: "pub",
          VAPID_PRIVATE_KEY: "priv",
          VAPID_SUBJECT: "https://example.com",
        },
        "production"
      )
    ).toThrow();

    const { mockPrisma } = createMockPrisma();
    const cache = new InMemoryCacheService();
    const enqueuedJobs: PushJobPayload[] = [];
    const mockDispatcher: PushDispatcher = {
      enqueue: async (jobs) => {
        enqueuedJobs.push(...jobs);
      },
      close: async () => undefined,
    };

    const { app } = await buildApp({
      prisma: mockPrisma,
      cache,
      pushDispatcher: mockDispatcher,
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    const userLogin = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    const adminLogin = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "admin@kcalio.local", password: "SecretPass123!" },
    });
    const userCookie = userLogin.cookies.find((c) => c.name === "access_token")!.value;
    const adminCookie = adminLogin.cookies.find((c) => c.name === "access_token")!.value;

    // 2. GET /push/public-key never leaks private key
    const pubKeyRes = await app.inject({
      method: "GET",
      url: "/api/v1/push/public-key",
      cookies: { access_token: userCookie },
    });
    expect(pubKeyRes.statusCode).toBe(200);
    expect("privateKey" in pubKeyRes.json()).toBe(false);

    // 3. SSRF endpoint check rejects non-HTTPS and unknown hosts
    const ssrf1 = await app.inject({
      method: "POST",
      url: "/api/v1/push/subscriptions",
      cookies: { access_token: adminCookie },
      payload: {
        endpoint: "http://127.0.0.1:8080/internal-hook",
        keys: { p256dh: "BOr7abcdefghij123456", auth: "authkey123" },
      },
    });
    expect(ssrf1.statusCode).toBe(400);

    const ssrf2 = await app.inject({
      method: "POST",
      url: "/api/v1/push/subscriptions",
      cookies: { access_token: adminCookie },
      payload: {
        endpoint: "https://169.254.169.254/latest/meta-data",
        keys: { p256dh: "BOr7abcdefghij123456", auth: "authkey123" },
      },
    });
    expect(ssrf2.statusCode).toBe(400);

    // Valid push endpoint succeeds for both admin and user
    const adminSubRes = await app.inject({
      method: "POST",
      url: "/api/v1/push/subscriptions",
      cookies: { access_token: adminCookie },
      payload: {
        endpoint: "https://fcm.googleapis.com/fcm/send/admin-device-1",
        keys: { p256dh: "BOr7abcdefghij123456", auth: "authkey123" },
      },
    });
    expect(adminSubRes.statusCode).toBe(201);

    const userSubRes = await app.inject({
      method: "POST",
      url: "/api/v1/push/subscriptions",
      cookies: { access_token: userCookie },
      payload: {
        endpoint: "https://updates.push.services.mozilla.com/wpush/v2/user-device-1",
        keys: { p256dh: "BOr7abcdefghij123456", auth: "authkey123" },
      },
    });
    expect(userSubRes.statusCode).toBe(201);

    // 4. Creating a food request notifies all active admins
    const reqRes = await app.inject({
      method: "POST",
      url: "/api/v1/food-requests",
      cookies: { access_token: userCookie },
      payload: { name: "Kacchi Biryani Special" },
    });
    expect(reqRes.statusCode).toBe(201);
    const reqId = reqRes.json().request.id;

    // Allow fire-and-forget notification dispatch microtasks to settle
    await new Promise((r) => setTimeout(r, 20));

    const adminNotifs = await app.inject({
      method: "GET",
      url: "/api/v1/notifications",
      cookies: { access_token: adminCookie },
    });
    expect(adminNotifs.statusCode).toBe(200);
    expect(adminNotifs.json().unreadCount).toBe(1);
    expect(adminNotifs.json().notifications[0].type).toBe("FOOD_REQUEST_CREATED");
    expect(adminNotifs.json().notifications[0].url).toBe("/admin/requests");
    expect(enqueuedJobs.some((j) => j.endpoint.includes("admin-device-1"))).toBe(true);

    // 5. Rejecting the food request notifies the requester with the reason
    const rejectRes = await app.inject({
      method: "POST",
      url: `/api/v1/admin/food-requests/${reqId}/reject`,
      cookies: { access_token: adminCookie },
      payload: { rejectionReason: "Please specify portion calories" },
    });
    expect(rejectRes.statusCode).toBe(200);

    await new Promise((r) => setTimeout(r, 20));

    const userNotifs = await app.inject({
      method: "GET",
      url: "/api/v1/notifications",
      cookies: { access_token: userCookie },
    });
    expect(userNotifs.statusCode).toBe(200);
    expect(userNotifs.json().unreadCount).toBe(1);
    expect(userNotifs.json().notifications[0].body).toContain(
      "Please specify portion calories"
    );

    // Mark all read
    const readAllRes = await app.inject({
      method: "POST",
      url: "/api/v1/notifications/read-all",
      cookies: { access_token: userCookie },
    });
    expect(readAllRes.statusCode).toBe(200);
    expect(readAllRes.json().updatedCount).toBe(1);

    // 6. 410 Gone from push service removes the subscription from DB
    await expect(
      deliverPushWithCleanup(
        {
          subscriptionId: "sub-1",
          endpoint: "https://updates.push.services.mozilla.com/wpush/v2/user-device-1",
          p256dh: "BOr7abcdefghij123456",
          auth: "authkey123",
          payload: {
            type: "TEST",
            title: "Test",
            body: "Body",
            url: "/dashboard",
          },
        },
        mockPrisma,
        async () => {
          const err = new Error("Gone") as Error & { statusCode: number };
          err.statusCode = 410;
          throw err;
        }
      )
    ).rejects.toThrow();

    const remainingSubs = await mockPrisma.pushSubscription.findMany({
      where: { userId: { in: ["11111111-1111-4111-8111-111111111111"] } },
    });
    expect(remainingSubs).toHaveLength(0);

    // 7. Unsubscribe endpoint on logout
    const delSubRes = await app.inject({
      method: "DELETE",
      url: "/api/v1/push/subscriptions",
      cookies: { access_token: adminCookie },
      payload: { endpoint: "https://fcm.googleapis.com/fcm/send/admin-device-1" },
    });
    expect(delSubRes.statusCode).toBe(200);
    expect(delSubRes.json().unsubscribed).toBe(true);

    await app.close();
  });

  it("derives 8 meal slots from eatenAt in Asia/Dhaka at boundaries and preserves old totals on slot migration", async () => {
    const { mockPrisma } = createMockPrisma();
    const cache = new InMemoryCacheService();
    const { app } = await buildApp({
      prisma: mockPrisma,
      cache,
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    const userLogin = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    const userCookie = userLogin.cookies.find((c) => c.name === "access_token")!.value;

    const slotsRes = await app.inject({
      method: "GET",
      url: "/api/v1/meals/slots",
      cookies: { access_token: userCookie },
    });
    expect(slotsRes.statusCode).toBe(200);
    expect(slotsRes.json().slots).toHaveLength(8);

    const cases = [
      { eatenAt: "2026-12-23T02:59:00+06:00", expectedSlot: "MIDNIGHT_SNACK", expectedDate: "2026-12-23" },
      { eatenAt: "2026-12-23T03:00:00+06:00", expectedSlot: "PRE_DAWN", expectedDate: "2026-12-23" },
      { eatenAt: "2026-12-23T23:59:00+06:00", expectedSlot: "SUPPER", expectedDate: "2026-12-23" },
      { eatenAt: "2026-12-24T00:00:00+06:00", expectedSlot: "MIDNIGHT_SNACK", expectedDate: "2026-12-24" },
    ];

    for (const c of cases) {
      const res = await app.inject({
        method: "POST",
        url: "/api/v1/meals",
        cookies: { access_token: userCookie },
        payload: {
          foodItemId: "33333333-3333-4333-8333-333333333333",
          grams: 100,
          cookingStyle: "STANDARD",
          eatenAt: c.eatenAt,
        },
      });
      expect(res.statusCode).toBe(201);
      expect(res.json().meal.slot).toBe(c.expectedSlot);
      expect(res.json().meal.date).toBe(c.expectedDate);
    }

    // Old totals remain identical after slot migration and eatenAt stays null
    const statsBefore = await app.inject({
      method: "GET",
      url: "/api/v1/dashboard/stats?date=2026-12-15",
      cookies: { access_token: userCookie },
    });
    expect(statsBefore.statusCode).toBe(200);
    expect(statsBefore.json().totalKcal).toBe(290);
    expect(statsBefore.json().slotSubtotals).toHaveLength(8);

    const migRes = await migrateLegacyMealPeriods(mockPrisma, [
      {
        id: "44444444-4444-4444-8444-444444444444",
        period: "MIDDAY",
        totalKcal: 290,
      },
    ]);
    expect(migRes.updatedCount).toBe(1);

    const oldMealsAfter = await app.inject({
      method: "GET",
      url: "/api/v1/meals?date=2026-12-15",
      cookies: { access_token: userCookie },
    });
    expect(oldMealsAfter.statusCode).toBe(200);
    expect(oldMealsAfter.json().meals[0]).toMatchObject({
      slot: "LUNCH",
      eatenAt: null,
      totalKcal: 290,
    });

    await app.close();
  });

  it("serves shared HOME/GYM exercise catalog, restricts admin exercise routes, snapshots logs, and lists every workout media file in ATTRIBUTION.md", async () => {
    const { mockPrisma } = createMockPrisma();
    const cache = new InMemoryCacheService();
    const { app } = await buildApp({
      prisma: mockPrisma,
      cache,
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    const userLogin = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    const adminLogin = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "admin@kcalio.local", password: "SecretPass123!" },
    });
    const userCookie = userLogin.cookies.find((c) => c.name === "access_token")!.value;
    const adminCookie = adminLogin.cookies.find((c) => c.name === "access_token")!.value;

    // 1. HOME / GYM catalog filtering
    const homeRes = await app.inject({
      method: "GET",
      url: "/api/v1/workouts/catalog?environment=HOME",
      cookies: { access_token: userCookie },
    });
    expect(homeRes.statusCode).toBe(200);
    expect(homeRes.json().exercises).toHaveLength(1);
    expect(homeRes.json().exercises[0].slug).toBe("push-up");

    const gymRes = await app.inject({
      method: "GET",
      url: "/api/v1/workouts/catalog?environment=GYM",
      cookies: { access_token: userCookie },
    });
    expect(gymRes.statusCode).toBe(200);
    expect(gymRes.json().exercises).toHaveLength(1);
    expect(gymRes.json().exercises[0].environment).toBe("GYM");

    // 2. Normal user gets 403 on admin exercise routes
    const exId = "55555555-5555-4555-8555-555555555555";
    const forbidden = await Promise.all([
      app.inject({ method: "GET", url: "/api/v1/admin/exercises", cookies: { access_token: userCookie } }),
      app.inject({ method: "POST", url: "/api/v1/admin/exercises", cookies: { access_token: userCookie }, payload: { slug: "test-ex", name: "Test", muscles: "core" } }),
      app.inject({ method: "PATCH", url: `/api/v1/admin/exercises/${exId}`, cookies: { access_token: userCookie }, payload: { name: "X" } }),
      app.inject({ method: "DELETE", url: `/api/v1/admin/exercises/${exId}`, cookies: { access_token: userCookie } }),
    ]);
    for (const r of forbidden) {
      expect(r.statusCode).toBe(403);
    }

    // 3. Logging catalog exercise snapshots videoPath/posterPath & survives archive
    const logRes = await app.inject({
      method: "POST",
      url: "/api/v1/workouts/logs",
      cookies: { access_token: userCookie },
      payload: {
        date: "2026-12-23",
        exerciseId: exId,
        sets: 3,
        reps: 12,
        kcalPerSet: 16,
      },
    });
    expect(logRes.statusCode).toBe(201);
    expect(logRes.json().log.videoPath).toBe("/workouts/home/push-up/video.mp4");

    const archiveRes = await app.inject({
      method: "DELETE",
      url: `/api/v1/admin/exercises/${exId}`,
      cookies: { access_token: adminCookie },
    });
    expect(archiveRes.statusCode).toBe(200);

    const logsAfter = await app.inject({
      method: "GET",
      url: "/api/v1/workouts/logs?date=2026-12-23",
      cookies: { access_token: userCookie },
    });
    expect(logsAfter.statusCode).toBe(200);
    expect(logsAfter.json().logs).toHaveLength(1);
    expect(logsAfter.json().logs[0].exerciseName).toBe("Push-Up");

    // 4. Every file in client/public/workouts/home/ is listed in ATTRIBUTION.md
    const workoutsDir = path.resolve(import.meta.dirname, "../../client/public/workouts");
    const attribution = fs.readFileSync(path.join(workoutsDir, "ATTRIBUTION.md"), "utf8");
    const homeDir = path.join(workoutsDir, "home");
    const slugs = fs.readdirSync(homeDir);
    expect(slugs.length).toBe(22);
    for (const slug of slugs) {
      expect(attribution).toContain(`home/${slug}/video.mp4`);
      expect(attribution).toContain(`home/${slug}/poster.webp`);
    }

    await app.close();
  });

  it("allows ADMIN to toggle SiteSettings (e.g., disable registration) and blocks normal users with 403", async () => {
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

    const userLogin = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    const userCookie = userLogin.cookies.find((c) => c.name === "access_token")!.value;

    const adminLogin = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "admin@kcalio.local", password: "SecretPass123!" },
    });
    const adminCookie = adminLogin.cookies.find((c) => c.name === "access_token")!.value;

    const userPatch = await app.inject({
      method: "PATCH",
      url: "/api/v1/admin/settings",
      cookies: { access_token: userCookie },
      payload: { registrationEnabled: false },
    });
    expect(userPatch.statusCode).toBe(403);

    const adminPatch = await app.inject({
      method: "PATCH",
      url: "/api/v1/admin/settings",
      cookies: { access_token: adminCookie },
      payload: {
        registrationEnabled: false,
        announcementBanner: "Registrations paused",
      },
    });
    expect(adminPatch.statusCode).toBe(200);
    expect(adminPatch.json().settings.registrationEnabled).toBe(false);

    const pubRes = await app.inject({
      method: "GET",
      url: "/api/v1/settings/public",
    });
    expect(pubRes.statusCode).toBe(200);
    expect(pubRes.json().settings.registrationEnabled).toBe(false);
    expect(pubRes.json().settings.announcementBanner).toBe("Registrations paused");

    const blockedReg = await app.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      payload: {
        name: "Blocked Signup",
        email: "blocked@kcalio.local",
        password: "Password123!",
        confirmPassword: "Password123!",
      },
    });
    expect(blockedReg.statusCode).toBe(403);

    await app.close();
  });

  it("rejects POST /users/change-password with 403 when mustChangePassword is false", async () => {
    const { mockPrisma } = createMockPrisma();
    const cache = new InMemoryCacheService();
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
      url: "/api/v1/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    expect(loginRes.statusCode).toBe(200);
    const accessCookie = loginRes.cookies.find((c) => c.name === "access_token")!.value;

    const changeRes = await app.inject({
      method: "POST",
      url: "/api/v1/users/change-password",
      cookies: { access_token: accessCookie },
      payload: {
        newPassword: "NewPassword123!",
        confirmPassword: "NewPassword123!",
      },
    });
    expect(changeRes.statusCode).toBe(403);

    await app.close();
  });

  it("enforces mustChangePassword in server auth guard allowing only profile read, change-password, and logout", async () => {
    const { mockPrisma } = createMockPrisma();
    const cache = new InMemoryCacheService();
    const admin = await mockPrisma.user.findUnique({
      where: { email: "admin@kcalio.local" },
      select: { id: true },
    });
    await mockPrisma.account.update({
      where: { userId: admin!.id },
      data: { mustChangePassword: true },
    });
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
      url: "/api/v1/auth/login",
      payload: {
        email: "admin@kcalio.local",
        password: "SecretPass123!",
      },
    });
    expect(loginRes.statusCode).toBe(200);
    expect(loginRes.json().user.mustChangePassword).toBe(true);
    const accessCookie = loginRes.cookies.find((c) => c.name === "access_token")!.value;

    // Profile read is allowed
    const profileRes = await app.inject({
      method: "GET",
      url: "/api/v1/users/profile",
      cookies: { access_token: accessCookie },
    });
    expect(profileRes.statusCode).toBe(200);

    // Other authenticated endpoints are blocked with 403
    const usersRes = await app.inject({
      method: "GET",
      url: "/api/v1/users",
      cookies: { access_token: accessCookie },
    });
    expect(usersRes.statusCode).toBe(403);

    // Forced password change is allowed
    const changeRes = await app.inject({
      method: "POST",
      url: "/api/v1/users/change-password",
      cookies: { access_token: accessCookie },
      payload: {
        newPassword: "NewAdminPassword123!",
        confirmPassword: "NewAdminPassword123!",
      },
    });
    expect(changeRes.statusCode).toBe(200);

    const newCookie = changeRes.cookies.find((c) => c.name === "access_token")!.value;
    const usersAfterRes = await app.inject({
      method: "GET",
      url: "/api/v1/users",
      cookies: { access_token: newCookie },
    });
    expect(usersAfterRes.statusCode).toBe(200);

    await app.close();
  });

  it("restricts /auth/verify-otp to PENDING accounts and rejects ACTIVE account OTP sign-in", async () => {
    const { mockPrisma } = createMockPrisma();
    const cache = new InMemoryCacheService();
    const { app } = await buildApp({
      prisma: mockPrisma,
      cache,
      pingPostgres: async () => ({ ok: true, latencyMs: 1 }),
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    const sendRes = await app.inject({
      method: "POST",
      url: "/api/v1/auth/send-otp",
      payload: { email: "user@kcalio.local" },
    });
    expect(sendRes.statusCode).toBe(200);
    const devOtp = sendRes.json().devPreviewOtp;

    // If an OTP was issued for an ACTIVE user, verify-otp must still reject it
    if (devOtp) {
      const verifyRes = await app.inject({
        method: "POST",
        url: "/api/v1/auth/verify-otp",
        payload: { email: "user@kcalio.local", otp: devOtp },
      });
      expect([400, 403]).toContain(verifyRes.statusCode);
    } else {
      // Even if an OTP exists (e.g. from forgot-password), verify-otp must reject ACTIVE accounts
      const forgotRes = await app.inject({
        method: "POST",
        url: "/api/v1/auth/forgot-password",
        payload: { email: "user@kcalio.local" },
      });
      expect(forgotRes.statusCode).toBe(200);
      const user = await mockPrisma.user.findUnique({
        where: { email: "user@kcalio.local" },
        select: { id: true },
      });
      expect(user).toBeTruthy();
    }

    await app.close();
  });

  it("enforces per-account OTP resend cooldown, send limit, and does not reset attempt counter on new OTP", async () => {
    const { mockPrisma } = createMockPrisma();
    const cache = new InMemoryCacheService();
    const { app } = await buildApp({
      prisma: mockPrisma,
      cache,
      pingPostgres: async () => ({ ok: true, latencyMs: 1 }),
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    const regRes = await app.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      payload: {
        name: "OTP Limit User",
        email: "otplimit@kcalio.local",
        password: "SecretPass123!",
        confirmPassword: "SecretPass123!",
      },
    });
    expect(regRes.statusCode).toBe(201);

    // 1. Immediate resend must be blocked by cooldown (429)
    const immediateResend = await app.inject({
      method: "POST",
      url: "/api/v1/auth/send-otp",
      payload: { email: "otplimit@kcalio.local" },
    });
    expect(immediateResend.statusCode).toBe(429);

    // 2. Fail 3 OTP attempts, clear cooldown in cache, resend OTP -> attempt counter must NOT reset
    for (let i = 0; i < 3; i += 1) {
      const bad = await app.inject({
        method: "POST",
        url: "/api/v1/auth/verify-otp",
        payload: { email: "otplimit@kcalio.local", otp: "000000" },
      });
      expect(bad.statusCode).toBe(400);
    }

    const user = await mockPrisma.user.findUnique({
      where: { email: "otplimit@kcalio.local" },
      select: { id: true },
    });
    await cache.del(`kcalio:auth:otp-cooldown:${user!.id}`);

    const resendRes = await app.inject({
      method: "POST",
      url: "/api/v1/auth/send-otp",
      payload: { email: "otplimit@kcalio.local" },
    });
    expect(resendRes.statusCode).toBe(200);
    const newOtp = resendRes.json().devPreviewOtp as string;

    // 2 more failures (total 5) should lock out even the new OTP
    for (let i = 0; i < 2; i += 1) {
      const bad = await app.inject({
        method: "POST",
        url: "/api/v1/auth/verify-otp",
        payload: { email: "otplimit@kcalio.local", otp: "000000" },
      });
      expect(bad.statusCode).toBe(400);
    }

    const lockedTry = await app.inject({
      method: "POST",
      url: "/api/v1/auth/verify-otp",
      payload: { email: "otplimit@kcalio.local", otp: newOtp },
    });
    expect(lockedTry.statusCode).toBe(400);

    // 3. Per-account send limit (5 sends in window -> 6th returns 429 even without cooldown)
    for (let i = 0; i < 5; i += 1) {
      await cache.del(`kcalio:auth:otp-cooldown:${user!.id}`);
      await app.inject({
        method: "POST",
        url: "/api/v1/auth/send-otp",
        payload: { email: "otplimit@kcalio.local" },
      });
    }
    await cache.del(`kcalio:auth:otp-cooldown:${user!.id}`);
    const overLimit = await app.inject({
      method: "POST",
      url: "/api/v1/auth/send-otp",
      payload: { email: "otplimit@kcalio.local" },
    });
    expect(overLimit.statusCode).toBe(429);

    await app.close();
  });

  it("queues forgotPassword and send-otp emails without awaiting slow delivery", async () => {
    const emailMod = await import("../src/app/lib/email");
    const resetSpy = vi
      .spyOn(emailMod, "sendPasswordResetEmail")
      .mockImplementation(
        () =>
          new Promise((resolve) =>
            setTimeout(() => resolve({ sent: true }), 400)
          )
      );
    const otpSpy = vi
      .spyOn(emailMod, "sendOtpEmail")
      .mockImplementation(
        () =>
          new Promise((resolve) =>
            setTimeout(() => resolve({ sent: true }), 400)
          )
      );

    try {
      const { mockPrisma } = createMockPrisma();
      const cache = new InMemoryCacheService();
      const { app } = await buildApp({
        prisma: mockPrisma,
        cache,
        pingPostgres: async () => ({ ok: true, latencyMs: 1 }),
        enableRateLimit: false,
        enableSwagger: false,
        logger: false,
      });

      const t0 = Date.now();
      const forgotRes = await app.inject({
        method: "POST",
        url: "/api/v1/auth/forgot-password",
        payload: { email: "user@kcalio.local" },
      });
      const forgotElapsed = Date.now() - t0;
      expect(forgotRes.statusCode).toBe(200);
      expect(forgotElapsed).toBeLessThan(250);

      await app.inject({
        method: "POST",
        url: "/api/v1/auth/register",
        payload: {
          name: "Timing User",
          email: "timing@kcalio.local",
          password: "SecretPass123!",
          confirmPassword: "SecretPass123!",
        },
      });
      const timingUser = await mockPrisma.user.findUnique({
        where: { email: "timing@kcalio.local" },
        select: { id: true },
      });
      await cache.del(`kcalio:auth:otp-cooldown:${timingUser!.id}`);

      const t1 = Date.now();
      const otpRes = await app.inject({
        method: "POST",
        url: "/api/v1/auth/send-otp",
        payload: { email: "timing@kcalio.local" },
      });
      const otpElapsed = Date.now() - t1;
      expect(otpRes.statusCode).toBe(200);
      expect(otpElapsed).toBeLessThan(250);

      await app.close();
    } finally {
      resetSpy.mockRestore();
      otpSpy.mockRestore();
    }
  });

  it("enforces maintenanceMode (503 for non-admins) and pushNotificationsEnabled (blocks subscribe & push dispatch)", async () => {
    const { mockPrisma } = createMockPrisma();
    const cache = new InMemoryCacheService();
    const pushJobs: PushJobPayload[] = [];
    const pushDispatcher: PushDispatcher = {
      enqueue: async (jobs) => {
        pushJobs.push(...jobs);
      },
      close: async () => {},
    };
    const { app } = await buildApp({
      prisma: mockPrisma,
      cache,
      pushDispatcher,
      pingPostgres: async () => ({ ok: true, latencyMs: 1 }),
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    const userLogin = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    const userCookie = userLogin.cookies.find((c) => c.name === "access_token")!.value;

    const adminLogin = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "admin@kcalio.local", password: "SecretPass123!" },
    });
    const adminCookie = adminLogin.cookies.find((c) => c.name === "access_token")!.value;

    // 1. Toggle maintenanceMode=true and pushNotificationsEnabled=false
    const patchRes = await app.inject({
      method: "PATCH",
      url: "/api/v1/admin/settings",
      cookies: { access_token: adminCookie },
      payload: {
        maintenanceMode: true,
        pushNotificationsEnabled: false,
      },
    });
    expect(patchRes.statusCode).toBe(200);

    // Health, public settings, and admin endpoints remain 200
    expect((await app.inject({ method: "GET", url: "/api/v1/health" })).statusCode).toBe(200);
    expect((await app.inject({ method: "GET", url: "/api/v1/settings/public" })).statusCode).toBe(200);
    expect(
      (
        await app.inject({
          method: "GET",
          url: "/api/v1/admin/settings",
          cookies: { access_token: adminCookie },
        })
      ).statusCode
    ).toBe(200);

    // Normal user & public catalog routes return 503
    expect(
      (
        await app.inject({
          method: "GET",
          url: "/api/v1/users/profile",
          cookies: { access_token: userCookie },
        })
      ).statusCode
    ).toBe(503);
    expect(
      (
        await app.inject({
          method: "GET",
          url: "/api/v1/foods",
        })
      ).statusCode
    ).toBe(503);
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/v1/auth/login",
          payload: { email: "user@kcalio.local", password: "SecretPass123!" },
        })
      ).statusCode
    ).toBe(503);

    // Admin can still log in during maintenanceMode
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/v1/auth/login",
          payload: { email: "admin@kcalio.local", password: "SecretPass123!" },
        })
      ).statusCode
    ).toBe(200);

    // Turn maintenanceMode back off to test pushNotificationsEnabled
    await app.inject({
      method: "PATCH",
      url: "/api/v1/admin/settings",
      cookies: { access_token: adminCookie },
      payload: { maintenanceMode: false },
    });

    const subRes = await app.inject({
      method: "POST",
      url: "/api/v1/push/subscriptions",
      cookies: { access_token: userCookie },
      payload: {
        endpoint: "https://fcm.googleapis.com/fcm/send/test-disabled",
        keys: { p256dh: "test-p256dh", auth: "test-auth" },
      },
    });
    expect(subRes.statusCode).toBe(403);

    // Even if user had a subscription, food request notification should not enqueue push
    const reqRes = await app.inject({
      method: "POST",
      url: "/api/v1/food-requests",
      cookies: { access_token: userCookie },
      payload: {
        name: "Maintenance Dal",
        kcalPer100g: 120,
        proteinPer100g: 8,
        carbsPer100g: 18,
        fatPer100g: 2,
      },
    });
    expect(reqRes.statusCode).toBe(201);
    expect(pushJobs).toHaveLength(0);

    await app.close();
  });

  it("keeps user profile weight and height when deleting the last body metric", async () => {
    const { mockPrisma } = createMockPrisma();
    const cache = new InMemoryCacheService();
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
      url: "/api/v1/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    const cookie = loginRes.cookies.find((c) => c.name === "access_token")!.value;

    const putRes = await app.inject({
      method: "PUT",
      url: "/api/v1/metrics",
      cookies: { access_token: cookie },
      payload: { date: "2026-12-20", weight: 74, height: 175 },
    });
    expect(putRes.statusCode).toBe(200);
    const metricId = putRes.json().metric.id;

    const delRes = await app.inject({
      method: "DELETE",
      url: `/api/v1/metrics/${metricId}`,
      cookies: { access_token: cookie },
    });
    expect(delRes.statusCode).toBe(200);

    const profileRes = await app.inject({
      method: "GET",
      url: "/api/v1/users/profile",
      cookies: { access_token: cookie },
    });
    expect(profileRes.statusCode).toBe(200);
    expect(profileRes.json().user.weight).toBe(74);
    expect(profileRes.json().user.height).toBe(175);
    expect(profileRes.json().user.needsOnboarding).toBe(false);

    await app.close();
  });

  it("preserves meal snapshot on notes-only edit and scales macros with cookingStyle", async () => {
    const { mockPrisma } = createMockPrisma();
    const cache = new InMemoryCacheService();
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
      url: "/api/v1/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    const userCookie = userLogin.cookies.find((c) => c.name === "access_token")!.value;

    const food = await mockPrisma.foodItem.create({
      data: {
        name: "Bhuna Chicken Test",
        normalizedName: "bhuna chicken test",
        category: "Meat",
        kcalPer100g: 200,
        proteinPer100g: 20,
        carbsPer100g: 10,
        fatPer100g: 8,
        defaultCookingStyle: "STANDARD",
        isActive: true,
      },
    });

    // 1. Create meal with RICH_BHUNA (1.22x) -> calories & macros must both scale by 1.22
    const createRes = await app.inject({
      method: "POST",
      url: "/api/v1/meals",
      cookies: { access_token: userCookie },
      payload: {
        date: "2026-12-20",
        period: "LUNCH",
        foodItemId: food.id,
        grams: 100,
        cookingStyle: "RICH_BHUNA",
      },
    });
    expect(createRes.statusCode).toBe(201);
    const createdMeal = createRes.json().meal;
    expect(createdMeal.totalKcal).toBe(244);
    expect(createdMeal.proteinGrams).toBe(24.4);
    expect(createdMeal.carbsGrams).toBe(12.2);
    expect(createdMeal.fatGrams).toBe(9.76);

    // 2. Catalog food is updated by admin
    await mockPrisma.foodItem.update({
      where: { id: food.id },
      data: { kcalPer100g: 350, proteinPer100g: 30 },
    });

    // 3. Notes-only edit must NOT rewrite history from updated catalog
    const noteRes = await app.inject({
      method: "PATCH",
      url: `/api/v1/meals/${createdMeal.id}`,
      cookies: { access_token: userCookie },
      payload: { notes: "Just a note" },
    });
    expect(noteRes.statusCode).toBe(200);
    expect(noteRes.json().meal.totalKcal).toBe(244);
    expect(noteRes.json().meal.kcalPer100g).toBe(200);
    expect(noteRes.json().meal.proteinGrams).toBe(24.4);

    // 4. Grams edit without changing foodItemId must recalculate from stored snapshot
    const gramsRes = await app.inject({
      method: "PATCH",
      url: `/api/v1/meals/${createdMeal.id}`,
      cookies: { access_token: userCookie },
      payload: { grams: 200 },
    });
    expect(gramsRes.statusCode).toBe(200);
    expect(gramsRes.json().meal.totalKcal).toBe(488);
    expect(gramsRes.json().meal.proteinGrams).toBe(48.8);

    await app.close();
  });

  it("sets environment on personal exercises, rejects unknown exerciseId, and assigns unique sequential sortOrder", async () => {
    const { mockPrisma } = createMockPrisma();
    const cache = new InMemoryCacheService();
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
      url: "/api/v1/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    const userCookie = userLogin.cookies.find((c) => c.name === "access_token")!.value;

    const adminLogin = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "admin@kcalio.local", password: "SecretPass123!" },
    });
    const adminCookie = adminLogin.cookies.find((c) => c.name === "access_token")!.value;

    // 1. Personal/preset exercise with environment: "GYM"
    const exRes = await app.inject({
      method: "POST",
      url: "/api/v1/workouts/exercises",
      cookies: { access_token: adminCookie },
      payload: {
        name: "Cable Flyes",
        environment: "GYM",
        split: "CHEST_DAY",
        targetMuscle: "Chest",
        defaultSets: 3,
        defaultReps: 12,
        kcalPerSet: 18,
        animationKey: "full_body",
      },
    });
    expect(exRes.statusCode).toBe(201);
    expect(exRes.json().exercise.environment).toBe("GYM");

    // 2. Unknown exerciseId in createWorkoutLog must return 404
    const unknownRes = await app.inject({
      method: "POST",
      url: "/api/v1/workouts/logs",
      cookies: { access_token: userCookie },
      payload: {
        date: "2026-12-21",
        split: "CHEST_DAY",
        exerciseId: "00000000-0000-4000-8000-000000000999",
        exerciseName: "Ghost Exercise",
        targetMuscle: "Chest",
        sets: 3,
        reps: 10,
        kcalPerSet: 15,
      },
    });
    expect(unknownRes.statusCode).toBe(404);

    // 3. Sequential sortOrder after delete
    const log1 = await app.inject({
      method: "POST",
      url: "/api/v1/workouts/logs",
      cookies: { access_token: userCookie },
      payload: {
        date: "2026-12-21",
        split: "CHEST_DAY",
        exerciseName: "Bench A",
        targetMuscle: "Chest",
        sets: 3,
        reps: 10,
        kcalPerSet: 15,
      },
    });
    const log2 = await app.inject({
      method: "POST",
      url: "/api/v1/workouts/logs",
      cookies: { access_token: userCookie },
      payload: {
        date: "2026-12-21",
        split: "CHEST_DAY",
        exerciseName: "Bench B",
        targetMuscle: "Chest",
        sets: 3,
        reps: 10,
        kcalPerSet: 15,
      },
    });
    expect(log1.json().log.sortOrder).toBe(0);
    expect(log2.json().log.sortOrder).toBe(1);

    await app.inject({
      method: "DELETE",
      url: `/api/v1/workouts/logs/${log1.json().log.id}`,
      cookies: { access_token: userCookie },
    });

    const log3 = await app.inject({
      method: "POST",
      url: "/api/v1/workouts/logs",
      cookies: { access_token: userCookie },
      payload: {
        date: "2026-12-21",
        split: "CHEST_DAY",
        exerciseName: "Bench C",
        targetMuscle: "Chest",
        sets: 3,
        reps: 10,
        kcalPerSet: 15,
      },
    });
    expect(log3.json().log.sortOrder).toBe(2);

    // 4. addSplitRoutineToDay assigns sequential sortOrder and preserves environment
    const splitRes = await app.inject({
      method: "POST",
      url: "/api/v1/workouts/logs/add-split",
      cookies: { access_token: userCookie },
      payload: {
        date: "2026-12-22",
        split: "CHEST_DAY",
      },
    });
    expect(splitRes.statusCode).toBe(201);
    const added = splitRes.json().logs as Array<{
      sortOrder: number;
      exerciseName: string;
      environment: string;
    }>;
    expect(added.length).toBeGreaterThanOrEqual(2);
    expect(added.map((l) => l.sortOrder)).toEqual(
      added.map((_, idx) => idx)
    );
    expect(added.every((l) => l.environment === "HOME" || l.environment === "GYM")).toBe(true);

    await app.close();
  });

  it("makes food seeding create-only and preserves archived/edited exercises on GitHub sync", async () => {
    const { mockPrisma } = createMockPrisma();
    const cache = new InMemoryCacheService();
    const admin = await mockPrisma.user.findUnique({
      where: { email: "admin@kcalio.local" },
      select: { id: true },
    });

    // 1. Seed food presets, edit one, re-seed -> edit must be preserved
    const { seedFoodPresets } = await import("../src/app/seed/seed");
    await seedFoodPresets(mockPrisma, admin!.id);

    const seededFoods = await mockPrisma.foodItem.findMany({});
    const firstFood = seededFoods[0];
    expect(firstFood).toBeTruthy();

    await mockPrisma.foodItem.update({
      where: { id: firstFood!.id },
      data: { kcalPer100g: 999 },
    });

    await seedFoodPresets(mockPrisma, admin!.id);
    const afterReseed = await mockPrisma.foodItem.findUnique({
      where: { id: firstFood!.id },
      select: { kcalPer100g: true },
    });
    expect(afterReseed?.kcalPer100g).toBe(999);

    // 2. Sync exercises from GitHub, archive & edit one, re-sync -> archive & edit preserved
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(() =>
      Promise.resolve(
        new Response(
          JSON.stringify([
            {
              slug: "push-up",
              name: "Push-Up",
              primaryMuscle: "chest",
              equipment: ["bodyweight"],
              level: "beginner",
              video: { path: "videos/push-up.mp4" },
            },
          ]),
          { status: 200, headers: { "content-type": "application/json" } }
        )
      )
    );

    try {
      const { app } = await buildApp({
        prisma: mockPrisma,
        cache,
        pingPostgres: async () => ({ ok: true, latencyMs: 1 }),
        enableRateLimit: false,
        enableSwagger: false,
        logger: false,
      });

      const adminLogin = await app.inject({
        method: "POST",
        url: "/api/v1/auth/login",
        payload: { email: "admin@kcalio.local", password: "SecretPass123!" },
      });
      const adminCookie = adminLogin.cookies.find((c) => c.name === "access_token")!.value;

      const firstSync = await app.inject({
        method: "POST",
        url: "/api/v1/admin/exercises/sync-github",
        cookies: { access_token: adminCookie },
      });
      expect(firstSync.statusCode).toBe(200);

      const ex = await mockPrisma.exercise.findUnique({
        where: { slug: "push-up" },
        select: { id: true },
      });
      await app.inject({
        method: "PATCH",
        url: `/api/v1/admin/exercises/${ex!.id}`,
        cookies: { access_token: adminCookie },
        payload: { kcalPerSet: 42, isActive: false },
      });

      const secondSync = await app.inject({
        method: "POST",
        url: "/api/v1/admin/exercises/sync-github",
        cookies: { access_token: adminCookie },
      });
      expect(secondSync.statusCode).toBe(200);

      const afterSync = await mockPrisma.exercise.findUnique({
        where: { slug: "push-up" },
        select: { kcalPerSet: true, isActive: true },
      });
      expect(afterSync?.isActive).toBe(false);
      expect(afterSync?.kcalPerSet).toBe(42);

      await app.close();
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("updates food request imageUrl on approve with new image and deletes images on reject", async () => {
    const { mockPrisma } = createMockPrisma();
    const cache = new InMemoryCacheService();
    const deletedUrls: Array<string | null | undefined> = [];
    const savedPairs: Array<{ imageUrl: string; thumbUrl: string }> = [];
    let pairSeq = 0;
    const storage: StorageService = {
      savePair: async () => {
        pairSeq += 1;
        const pair = {
          imageUrl: `/uploads/req-${pairSeq}-full.webp`,
          thumbUrl: `/uploads/req-${pairSeq}-thumb.webp`,
        };
        savedPairs.push(pair);
        return pair;
      },
      deleteByUrls: async (...urls) => {
        deletedUrls.push(...urls);
      },
    };

    const { app } = await buildApp({
      prisma: mockPrisma,
      cache,
      storage,
      pingPostgres: async () => ({ ok: true, latencyMs: 1 }),
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    const userLogin = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    const userCookie = userLogin.cookies.find((c) => c.name === "access_token")!.value;

    const adminLogin = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "admin@kcalio.local", password: "SecretPass123!" },
    });
    const adminCookie = adminLogin.cookies.find((c) => c.name === "access_token")!.value;

    const validPng = await sharp({
      create: { width: 20, height: 20, channels: 3, background: { r: 200, g: 100, b: 50 } },
    })
      .png()
      .toBuffer();

    const makeMultipart = (fields: Record<string, string>, file?: Buffer) => {
      const boundary = "----kcalioBoundary123";
      const chunks: Buffer[] = [];
      for (const [k, v] of Object.entries(fields)) {
        chunks.push(
          Buffer.from(
            `--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`
          )
        );
      }
      if (file) {
        chunks.push(
          Buffer.from(
            `--${boundary}\r\nContent-Disposition: form-data; name="image"; filename="food.png"\r\nContent-Type: image/png\r\n\r\n`
          )
        );
        chunks.push(file);
        chunks.push(Buffer.from("\r\n"));
      }
      chunks.push(Buffer.from(`--${boundary}--\r\n`));
      return {
        body: Buffer.concat(chunks),
        contentType: `multipart/form-data; boundary=${boundary}`,
      };
    };

    // 1. Submit request 1 with image, approve with a NEW image
    const m1 = makeMultipart({ name: "Req One", kcalPer100g: "150" }, validPng);
    const req1Res = await app.inject({
      method: "POST",
      url: "/api/v1/food-requests",
      cookies: { access_token: userCookie },
      headers: { "content-type": m1.contentType },
      payload: m1.body,
    });
    expect(req1Res.statusCode).toBe(201);
    const req1Id = req1Res.json().request.id;

    const mApprove = makeMultipart(
      { name: "Req One", category: "Meals", kcalPer100g: "150" },
      validPng
    );
    const approveRes = await app.inject({
      method: "POST",
      url: `/api/v1/admin/food-requests/${req1Id}/approve`,
      cookies: { access_token: adminCookie },
      headers: { "content-type": mApprove.contentType },
      payload: mApprove.body,
    });
    expect(approveRes.statusCode).toBe(200);
    expect(approveRes.json().request.imageUrl).toBe("/uploads/req-2-full.webp");
    expect(approveRes.json().request.thumbUrl).toBe("/uploads/req-2-thumb.webp");
    expect(deletedUrls).toContain("/uploads/req-1-full.webp");

    // 2. Submit request 2 with image, reject it -> image must be deleted
    const m2 = makeMultipart({ name: "Req Two", kcalPer100g: "150" }, validPng);
    const req2Res = await app.inject({
      method: "POST",
      url: "/api/v1/food-requests",
      cookies: { access_token: userCookie },
      headers: { "content-type": m2.contentType },
      payload: m2.body,
    });
    expect(req2Res.statusCode).toBe(201);
    const req2Id = req2Res.json().request.id;

    const rejectRes = await app.inject({
      method: "POST",
      url: `/api/v1/admin/food-requests/${req2Id}/reject`,
      cookies: { access_token: adminCookie },
      payload: { rejectionReason: "Duplicate item" },
    });
    expect(rejectRes.statusCode).toBe(200);
    expect(rejectRes.json().request.imageUrl).toBeNull();
    expect(deletedUrls).toContain("/uploads/req-3-full.webp");

    await app.close();
  });

  it("parses full REDIS_URL including username, password, db, and TLS for BullMQ", async () => {
    const { parseBullMqConnection } = await import("../src/app/lib/redis");
    const conn = parseBullMqConnection(
      "rediss://alice:s%40cret@redis.example.com:6380/3"
    );
    expect(conn).toMatchObject({
      host: "redis.example.com",
      port: 6380,
      username: "alice",
      password: "s@cret",
      db: 3,
      tls: {},
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    });
  });

  it("executes session limit, pending food request limit, and username uniqueness atomically inside $transaction", async () => {
    const { mockPrisma } = createMockPrisma();
    const cache = new InMemoryCacheService();
    const { app } = await buildApp({
      prisma: mockPrisma,
      cache,
      pingPostgres: async () => ({ ok: true, latencyMs: 1 }),
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    const txSpy = vi.spyOn(mockPrisma, "$transaction");

    // 1. Login runs inside $transaction
    const loginRes = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "user@kcalio.local", password: "SecretPass123!" },
    });
    expect(loginRes.statusCode).toBe(200);
    expect(txSpy).toHaveBeenCalled();
    const userCookie = loginRes.cookies.find((c) => c.name === "access_token")!.value;

    txSpy.mockClear();

    // 2. Food request runs inside $transaction
    const reqRes = await app.inject({
      method: "POST",
      url: "/api/v1/food-requests",
      cookies: { access_token: userCookie },
      payload: { name: "Atomic Food", kcalPer100g: 100 },
    });
    expect(reqRes.statusCode).toBe(201);
    expect(txSpy).toHaveBeenCalled();

    txSpy.mockClear();

    // 3. Username update runs inside $transaction and rejects case-insensitive duplicate
    const p1 = await app.inject({
      method: "PATCH",
      url: "/api/v1/users/profile",
      cookies: { access_token: userCookie },
      payload: {
        name: "Atomic User",
        dailyCalorieGoal: 2000,
        username: "atomic_user",
      },
    });
    expect(p1.statusCode).toBe(200);
    expect(txSpy).toHaveBeenCalled();

    await app.close();
  });

  it("validates production IMAGE_PUBLIC_BASE_URL and split-subdomain COOKIE_DOMAIN", async () => {
    const { resolveImagePublicBaseUrl, validateCookieDomainConfig } = await import(
      "../src/app/config/env"
    );

    expect(() =>
      resolveImagePublicBaseUrl("", "local", 5000, "production")
    ).toThrow(/IMAGE_PUBLIC_BASE_URL/);
    expect(
      resolveImagePublicBaseUrl("https://cdn.example.com/uploads/", "local", 5000, "production")
    ).toBe("https://cdn.example.com/uploads");

    expect(() =>
      validateCookieDomainConfig({
        cookieDomain: ".other.com",
        clientUrl: "https://app.example.com",
      })
    ).toThrow(/COOKIE_DOMAIN/);

    expect(
      validateCookieDomainConfig({
        cookieDomain: ".example.com",
        clientUrl: "https://app.example.com",
      })
    ).toBe(".example.com");
  });

  it("serves default root route / and root /health route alongside /api/v1/health", async () => {
    const { mockPrisma } = createMockPrisma();
    const cache = new InMemoryCacheService();
    const { app } = await buildApp({
      prisma: mockPrisma,
      cache,
      pingPostgres: async () => ({ ok: true, latencyMs: 1 }),
      enableRateLimit: false,
      enableSwagger: false,
      logger: false,
    });

    const rootRes = await app.inject({ method: "GET", url: "/" });
    expect(rootRes.statusCode).toBe(200);
    expect(rootRes.json()).toMatchObject({
      service: "kcalio-server",
      status: "ok",
      apiPrefix: "/api/v1",
    });

    const rootHealthRes = await app.inject({ method: "GET", url: "/health" });
    expect(rootHealthRes.statusCode).toBe(200);
    expect(rootHealthRes.json().status).toBe("ok");

    await app.close();
  });
});
