import bcrypt from "bcryptjs";
import { env } from "../../config/env";
import {
  CACHE_TTL,
  bumpCacheVersion,
  cacheKeys,
  type CacheService,
} from "../../lib/cache";
import { sendPasswordChangedEmail } from "../../lib/email";
import {
  ALL_AVATAR_IDS,
  getDefaultAvatarForGender,
  isAvatarValidForGender,
  type AvatarId,
} from "../../lib/avatars";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../lib/errors";
import {
  ActivityLevel,
  calculateAge,
  calculateBmi,
  calculateBmr,
  calculatePersonalizedRecommendations,
  DEFAULT_TIMEZONE,
  DietaryPreference,
  FitnessGoal,
  FoodRequestStatus,
  getTodayDateKey,
  parseCalendarDate,
  Role,
  toDateKey,
  UserStatus,
  type Gender,
} from "../../lib/nutrition";
import { hashToken, parseExpiryToSeconds } from "../../lib/tokens";
import type { PrismaClient } from "../../../generated/prisma/client";
import { AUTH_CONSTANTS } from "../auth/auth.constant";
import type { UserProfileDTO } from "../auth/auth.interface";
import { AuthService, toUserProfileDTO } from "../auth/auth.service";
import type { SettingsService } from "../settings/settings.service";
import {
  awardEligibleBadges,
  computeStreaksAndBadges,
  MILESTONE_BADGE_CATALOG,
} from "../streaks/streaks.service";
import { USER_PUBLIC_SELECT, USERS_MESSAGES } from "./users.constant";
import type {
  AdminUserSummaryDTO,
  PasswordUpdateResult,
  UpdateProfileBody,
} from "./users.interface";

function toAdminUserSummaryDTO(
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    status: string;
    phoneNumber: string | null;
    dateOfBirth: Date | null;
    height: number | null;
    weight: number | null;
    gender: string | null;
    avatar?: string | null;
    dailyCalorieGoal: number;
    createdAt?: Date;
    updatedAt?: Date;
    _count?: { sessions: number };
  },
  activeSessionCountOverride?: number
): AdminUserSummaryDTO {
  const normalizedAvatar =
    user.avatar && (ALL_AVATAR_IDS as readonly string[]).includes(user.avatar)
      ? (user.avatar as AvatarId)
      : null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as Role,
    status: user.status as UserStatus,
    phoneNumber: user.phoneNumber ?? null,
    dateOfBirth: user.dateOfBirth ? toDateKey(user.dateOfBirth) : null,
    age: calculateAge(user.dateOfBirth),
    height: user.height ?? null,
    weight: user.weight ?? null,
    gender: (user.gender as Gender | null) ?? null,
    avatar: normalizedAvatar,
    dailyCalorieGoal: user.dailyCalorieGoal,
    activeSessionCount:
      activeSessionCountOverride ?? user._count?.sessions ?? 0,
    createdAt: user.createdAt?.toISOString(),
    updatedAt: user.updatedAt?.toISOString(),
  };
}

export class UsersService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly cache: CacheService,
    private readonly authService: AuthService,
    private readonly settings?: SettingsService
  ) {}

  async getSessionUser(userId: string): Promise<UserProfileDTO> {
    const cachedProfile = await this.cache.get<UserProfileDTO>(
      cacheKeys.userProfile(userId)
    );
    if (cachedProfile) {
      return cachedProfile;
    }

    const sessionCacheKey = cacheKeys.sessionUser(userId);
    const cachedSession = await this.cache.get<UserProfileDTO>(sessionCacheKey);
    if (cachedSession) {
      return cachedSession;
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: USER_PUBLIC_SELECT,
    });

    if (!user) {
      throw new NotFoundError(USERS_MESSAGES.USER_NOT_FOUND);
    }

    const dto = toUserProfileDTO(user);
    await this.cache.set(sessionCacheKey, dto, CACHE_TTL.USER_PROFILE_SECONDS);
    return dto;
  }

  async getProfile(userId: string): Promise<UserProfileDTO> {
    const cacheKey = cacheKeys.userProfile(userId);
    const cached = await this.cache.get<UserProfileDTO>(cacheKey);
    if (cached) {
      return cached;
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: USER_PUBLIC_SELECT,
    });

    if (!user) {
      throw new NotFoundError(USERS_MESSAGES.USER_NOT_FOUND);
    }

    const baseDto = toUserProfileDTO(user);
    const { streaks, badges } = await computeStreaksAndBadges(this.prisma, {
      id: user.id,
      role: user.role,
      dailyCalorieGoal: user.dailyCalorieGoal,
      timezone: user.timezone,
    });
    const dto: UserProfileDTO = { ...baseDto, streaks, badges };
    await this.cache.set(cacheKey, dto, CACHE_TTL.USER_PROFILE_SECONDS);
    return dto;
  }

  async updateProfile(
    userId: string,
    input: UpdateProfileBody
  ): Promise<UserProfileDTO> {
    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        role: true,
        gender: true,
        avatar: true,
        weight: true,
        height: true,
        dateOfBirth: true,
        fitnessGoal: true,
        activityLevel: true,
        dietaryPreference: true,
        targetWeight: true,
        username: true,
      },
    });
    if (!existing) {
      throw new NotFoundError(USERS_MESSAGES.USER_NOT_FOUND);
    }

    const isAdmin = existing.role === Role.ADMIN;
    let nextAvatar: string | null | undefined = isAdmin ? null : input.avatar;
    let nextUsername: string | null | undefined = isAdmin ? "Kcalio" : input.username;
    const nextIsProfilePublic: boolean | undefined = isAdmin
      ? false
      : input.isProfilePublic;

    if (!isAdmin && input.username !== undefined && input.username !== null) {
      if (input.username.trim().toLowerCase() === "kcalio") {
        throw new BadRequestError("The username 'Kcalio' is reserved for system administrators.");
      }
      nextUsername = input.username.trim();
    }

    if (!isAdmin && (input.avatar !== undefined || input.gender !== undefined)) {
      const effectiveGender =
        input.gender !== undefined
          ? input.gender
          : ((existing.gender as Gender | null) ?? null);

      if (input.avatar !== undefined && input.avatar !== null) {
        if (!isAvatarValidForGender(input.avatar, effectiveGender)) {
          throw new BadRequestError(USERS_MESSAGES.AVATAR_GENDER_MISMATCH);
        }
      } else if (input.avatar === undefined && input.gender !== undefined) {
        if (!effectiveGender) {
          nextAvatar = null;
        } else if (
          !existing.avatar ||
          !isAvatarValidForGender(existing.avatar, effectiveGender)
        ) {
          nextAvatar = getDefaultAvatarForGender(effectiveGender);
        }
      }
    }

    let updated;
    try {
      updated = await this.prisma.$transaction(async (tx) => {
        if (!isAdmin && nextUsername !== undefined && nextUsername !== null) {
          if (
            typeof (tx as unknown as { $executeRaw?: unknown }).$executeRaw ===
            "function"
          ) {
            const lockKey = `username:${nextUsername.toLowerCase()}`;
            await (
              tx as unknown as {
                $executeRaw: (
                  strings: TemplateStringsArray,
                  ...values: unknown[]
                ) => Promise<unknown>;
              }
            ).$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;
          }

          const conflict = await tx.user.findFirst({
            where: {
              username: { equals: nextUsername, mode: "insensitive" },
              id: { not: userId },
            },
            select: { id: true },
          });
          if (conflict) {
            throw new ConflictError("That username is already taken.");
          }
        }

        return tx.user.update({
          where: { id: userId },
          data: {
            name: input.name,
            username: nextUsername,
            isProfilePublic: nextIsProfilePublic,
            dailyCalorieGoal: isAdmin
              ? undefined
              : input.autoCalculateCalories
                ? calculatePersonalizedRecommendations({
                    weightKg:
                      input.weight !== undefined ? input.weight : existing.weight,
                    heightCm:
                      input.height !== undefined ? input.height : existing.height,
                    age: calculateAge(
                      input.dateOfBirth !== undefined
                        ? input.dateOfBirth
                          ? parseCalendarDate(input.dateOfBirth)
                          : null
                        : existing.dateOfBirth
                    ),
                    gender:
                      input.gender !== undefined
                        ? input.gender
                        : ((existing.gender as Gender | null) ?? null),
                    fitnessGoal:
                      input.fitnessGoal ??
                      (existing.fitnessGoal as FitnessGoal | undefined) ??
                      FitnessGoal.MAINTAIN_WEIGHT,
                    activityLevel:
                      input.activityLevel ??
                      (existing.activityLevel as ActivityLevel | undefined) ??
                      ActivityLevel.MODERATE,
                    dietaryPreference:
                      input.dietaryPreference ??
                      (existing.dietaryPreference as DietaryPreference | undefined) ??
                      DietaryPreference.BALANCED,
                    targetWeightKg:
                      input.targetWeight !== undefined
                        ? input.targetWeight
                        : existing.targetWeight,
                  }).recommendedCalories
                : input.dailyCalorieGoal,
            fitnessGoal: isAdmin ? undefined : input.fitnessGoal,
            targetWeight: isAdmin
              ? undefined
              : input.targetWeight !== undefined
                ? input.targetWeight
                : undefined,
            activityLevel: isAdmin ? undefined : input.activityLevel,
            dietaryPreference: isAdmin ? undefined : input.dietaryPreference,
            timezone: input.timezone,
            phoneNumber:
              input.phoneNumber !== undefined ? input.phoneNumber || null : undefined,
            dateOfBirth: isAdmin
              ? undefined
              : input.dateOfBirth !== undefined
                ? input.dateOfBirth
                  ? parseCalendarDate(input.dateOfBirth)
                  : null
                : undefined,
            height: isAdmin
              ? undefined
              : input.height !== undefined
                ? input.height
                : undefined,
            weight: isAdmin
              ? undefined
              : input.weight !== undefined
                ? input.weight
                : undefined,
            gender: isAdmin
              ? undefined
              : input.gender !== undefined
                ? input.gender
                : undefined,
            avatar: nextAvatar,
          },
          select: USER_PUBLIC_SELECT,
        });
      });
    } catch (err) {
      if (
        typeof err === "object" &&
        err !== null &&
        "code" in err &&
        (err as { code?: string }).code === "P2002"
      ) {
        throw new ConflictError("That username is already taken.");
      }
      throw err;
    }

    const weightChanged =
      !isAdmin && input.weight !== undefined && input.weight !== existing.weight;
    const heightChanged =
      !isAdmin && input.height !== undefined && input.height !== existing.height;

    if (
      (weightChanged || heightChanged) &&
      updated.height !== null &&
      updated.weight !== null
    ) {
      const todayUtc = parseCalendarDate(getTodayDateKey(updated.timezone));
      const age = calculateAge(updated.dateOfBirth, todayUtc);
      const bmi = calculateBmi(updated.weight, updated.height) ?? 0;
      const bmr = calculateBmr({
        weightKg: updated.weight,
        heightCm: updated.height,
        age,
        gender: (updated.gender as Gender | null) ?? null,
      });

      await this.prisma.bodyMetricLog.upsert({
        where: {
          userId_date: {
            userId,
            date: todayUtc,
          },
        },
        update: {
          weight: updated.weight,
          height: updated.height,
          bmi,
          bmr,
        },
        create: {
          userId,
          date: todayUtc,
          weight: updated.weight,
          height: updated.height,
          bmi,
          bmr,
        },
      });
    }

    await awardEligibleBadges(this.prisma, {
      id: updated.id,
      role: updated.role,
      dailyCalorieGoal: updated.dailyCalorieGoal,
      timezone: updated.timezone,
    }).catch(() => undefined);

    const baseDto = toUserProfileDTO(updated);
    const { streaks, badges } = await computeStreaksAndBadges(this.prisma, {
      id: updated.id,
      role: updated.role,
      dailyCalorieGoal: updated.dailyCalorieGoal,
      timezone: updated.timezone,
    });
    const dto: UserProfileDTO = { ...baseDto, streaks, badges };

    await Promise.all([
      this.cache.set(
        cacheKeys.userProfile(userId),
        dto,
        CACHE_TTL.USER_PROFILE_SECONDS
      ),
      this.cache.del(cacheKeys.sessionUser(userId)),
      ...(existing.username
        ? [this.cache.del(cacheKeys.publicProfile(existing.username))]
        : []),
      ...(updated.username
        ? [this.cache.del(cacheKeys.publicProfile(updated.username))]
        : []),
      bumpCacheVersion(this.cache, cacheKeys.dashboardStatsVersion(userId)),
      bumpCacheVersion(this.cache, cacheKeys.bodyMetricsVersion(userId)),
    ]);

    return dto;
  }

  private async applyPasswordChange(
    userId: string,
    newPassword: string,
    profileSource: {
      id: string;
      name: string;
      email: string;
      role: string;
      status: string;
      phoneNumber: string | null;
      dateOfBirth: Date | null;
      height: number | null;
      weight: number | null;
      gender: string | null;
      dailyCalorieGoal: number;
      createdAt?: Date;
      updatedAt?: Date;
    },
    userAgent?: string | null
  ) {
    const hashedPassword = await bcrypt.hash(
      newPassword,
      AUTH_CONSTANTS.BCRYPT_SALT_ROUNDS
    );
    const revokedAtMs = Date.now();
    const accessTtl = parseExpiryToSeconds(env.ACCESS_TOKEN_EXPIRES_IN, 3600);

    await this.prisma.$transaction([
      this.prisma.account.update({
        where: { userId },
        data: {
          password: hashedPassword,
          mustChangePassword: false,
        },
      }),
      this.prisma.user.update({
        where: { id: userId },
        data: { revokedBefore: new Date(revokedAtMs) },
      }),
      this.prisma.session.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date(revokedAtMs) },
      }),
    ]);

    const safeProfile = toUserProfileDTO({
      ...profileSource,
      account: { mustChangePassword: false },
    });

    await Promise.all([
      this.cache.setString(
        cacheKeys.revokedBefore(userId),
        String(revokedAtMs),
        accessTtl
      ),
      this.cache.del(cacheKeys.authUser(userId)),
      this.cache.set(
        cacheKeys.userProfile(userId),
        safeProfile,
        CACHE_TTL.USER_PROFILE_SECONDS
      ),
    ]);

    void sendPasswordChangedEmail({
      to: safeProfile.email,
      name: safeProfile.name,
    }).catch(() => undefined);

    return this.authService.issueDualTokenSession(
      {
        id: safeProfile.id,
        email: safeProfile.email,
        role: safeProfile.role as Role,
        name: safeProfile.name,
        mustChangePassword: false,
      },
      userAgent,
      revokedAtMs + 1
    );
  }

  async changePasswordForced(
    userId: string,
    newPassword: string,
    userAgent?: string | null
  ): Promise<PasswordUpdateResult> {
    const existingUser = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...USER_PUBLIC_SELECT,
        account: {
          select: {
            mustChangePassword: true,
          },
        },
      },
    });

    if (!existingUser) {
      throw new NotFoundError(USERS_MESSAGES.USER_NOT_FOUND);
    }

    if (!existingUser.account?.mustChangePassword) {
      throw new ForbiddenError(
        "Current password is required to change your password."
      );
    }

    const tokens = await this.applyPasswordChange(
      userId,
      newPassword,
      existingUser,
      userAgent
    );

    return {
      message: USERS_MESSAGES.PASSWORD_UPDATED,
      tokens,
    };
  }

  async changePasswordVoluntary(
    userId: string,
    currentPassword: string,
    newPassword: string,
    userAgent?: string | null
  ): Promise<PasswordUpdateResult> {
    const userWithSecret = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...USER_PUBLIC_SELECT,
        account: {
          select: {
            password: true,
            mustChangePassword: true,
          },
        },
      },
    });

    if (!userWithSecret || !userWithSecret.account) {
      throw new NotFoundError(USERS_MESSAGES.USER_NOT_FOUND);
    }

    const matches = await bcrypt.compare(
      currentPassword,
      userWithSecret.account.password
    );
    if (!matches) {
      throw new BadRequestError(USERS_MESSAGES.CURRENT_PASSWORD_INCORRECT);
    }

    const tokens = await this.applyPasswordChange(
      userId,
      newPassword,
      userWithSecret,
      userAgent
    );

    return {
      message: USERS_MESSAGES.PASSWORD_CHANGED,
      tokens,
    };
  }

  async listUsersAdmin(query: {
    cursor?: string;
    limit?: number;
    search?: string;
    status?: UserStatus;
    role?: Role;
  } = {}): Promise<{ users: AdminUserSummaryDTO[]; nextCursor: string | null }> {
    const now = new Date();
    const limit = query.limit ?? 50;
    const search = query.search?.trim();
    const users = await this.prisma.user.findMany({
      where: {
        ...(query.status ? { status: query.status } : {}),
        ...(query.role ? { role: query.role } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
                { username: { contains: search, mode: "insensitive" } },
                { phoneNumber: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      take: limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        phoneNumber: true,
        dateOfBirth: true,
        height: true,
        weight: true,
        gender: true,
        dailyCalorieGoal: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            sessions: {
              where: {
                revokedAt: null,
                expiresAt: { gt: now },
              },
            },
          },
        },
      },
    });

    const hasMore = users.length > limit;
    const pageRows = hasMore ? users.slice(0, limit) : users;
    const nextCursor = hasMore ? pageRows[pageRows.length - 1]?.id ?? null : null;

    return {
      users: pageRows.map((u) => toAdminUserSummaryDTO(u)),
      nextCursor,
    };
  }

  async updateUserStatusAdmin(
    adminUserId: string,
    targetUserId: string,
    status: UserStatus
  ): Promise<{
    message: string;
    deletedSessions: number;
    user: AdminUserSummaryDTO;
  }> {
    if (adminUserId === targetUserId) {
      throw new BadRequestError(USERS_MESSAGES.CANNOT_CHANGE_OWN_STATUS);
    }

    const existing = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundError(USERS_MESSAGES.USER_NOT_FOUND);
    }

    const revokedAtMs = Date.now();
    const accessTtl = parseExpiryToSeconds(env.ACCESS_TOKEN_EXPIRES_IN, 3600);

    const [updatedUser, deletedSessionsRes] = await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: targetUserId },
        data: { status, revokedBefore: new Date(revokedAtMs) },
        select: {
          id: true,
          name: true,
          username: true,
          email: true,
          role: true,
          status: true,
          phoneNumber: true,
          dateOfBirth: true,
          height: true,
          weight: true,
          gender: true,
          dailyCalorieGoal: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      this.prisma.session.deleteMany({
        where: { userId: targetUserId },
      }),
    ]);

    await Promise.all([
      this.cache.setString(
        cacheKeys.revokedBefore(targetUserId),
        String(revokedAtMs),
        accessTtl
      ),
      this.cache.del(cacheKeys.authUser(targetUserId)),
      this.cache.del(cacheKeys.userProfile(targetUserId)),
      this.cache.del(cacheKeys.sessionUser(targetUserId)),
      this.cache.del(cacheKeys.adminMonitorStats()),
      ...(updatedUser.username
        ? [this.cache.del(cacheKeys.publicProfile(updatedUser.username))]
        : []),
    ]);

    return {
      message: USERS_MESSAGES.STATUS_UPDATED,
      deletedSessions: deletedSessionsRes.count,
      user: toAdminUserSummaryDTO(updatedUser, 0),
    };
  }

  async getPublicProfileByUsername(username: string) {
    const siteSettings = await this.settings?.getSettings();
    if (siteSettings && !siteSettings.publicProfilesEnabled) {
      throw new NotFoundError("Public profiles are disabled.");
    }
    const trimmed = username.trim();
    const publicCacheKey = cacheKeys.publicProfile(trimmed);
    const cachedPublic = await this.cache.get<Record<string, unknown>>(publicCacheKey);
    if (cachedPublic) {
      return cachedPublic;
    }

    const user = await this.prisma.user.findFirst({
      where: { username: { equals: trimmed, mode: "insensitive" } },
      select: {
        id: true,
        name: true,
        username: true,
        role: true,
        status: true,
        isProfilePublic: true,
        avatar: true,
        gender: true,
        dailyCalorieGoal: true,
        timezone: true,
        createdAt: true,
      },
    });

    if (
      !user ||
      user.role === Role.ADMIN ||
      !user.isProfilePublic ||
      user.status !== UserStatus.ACTIVE ||
      !user.username
    ) {
      throw new NotFoundError("Public profile not found.");
    }

    const { streaks, badges, counts } = await computeStreaksAndBadges(
      this.prisma,
      {
        id: user.id,
        role: user.role,
        dailyCalorieGoal: user.dailyCalorieGoal,
        timezone: user.timezone,
      }
    );
    const totalWorkoutsCompleted = counts.totalCompletedWorkoutsCount;
    const totalMealsLogged = counts.totalMealsCount;

    const normalizedAvatar =
      user.avatar && (ALL_AVATAR_IDS as readonly string[]).includes(user.avatar)
        ? (user.avatar as AvatarId)
        : null;

    const result = {
      profile: {
        name: user.name,
        username: user.username,
        avatar: normalizedAvatar,
        gender: (user.gender as Gender | null) ?? null,
        dailyCalorieGoal: user.dailyCalorieGoal,
        streaks,
        badges: badges.filter((b) => b.earned),
        stats: {
          totalWorkoutsCompleted,
          totalMealsLogged,
          memberSince: toDateKey(user.createdAt),
        },
      },
    };
    await this.cache.set(
      publicCacheKey,
      result,
      CACHE_TTL.PUBLIC_PROFILE_SECONDS
    );
    return result;
  }

  async listUserSessions(userId: string, currentRefreshToken?: string) {
    const now = new Date();
    const currentHash = currentRefreshToken
      ? hashToken(currentRefreshToken)
      : null;

    const rows = await this.prisma.session.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: now },
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        tokenHash: true,
        userAgent: true,
        createdAt: true,
        expiresAt: true,
      },
    });

    return {
      sessions: rows.map((row) => ({
        id: row.id,
        userAgent: row.userAgent ?? null,
        createdAt: row.createdAt.toISOString(),
        expiresAt: row.expiresAt.toISOString(),
        isCurrent: Boolean(currentHash && row.tokenHash === currentHash),
      })),
      maxSessions: AUTH_CONSTANTS.MAX_ACTIVE_SESSIONS,
    };
  }

  async revokeUserSession(userId: string, sessionId: string) {
    const existing = await this.prisma.session.findFirst({
      where: { id: sessionId, userId, revokedAt: null },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundError("Session not found or already revoked.");
    }

    const accessTtl = parseExpiryToSeconds(env.ACCESS_TOKEN_EXPIRES_IN, 3600);
    await Promise.all([
      this.prisma.session.update({
        where: { id: existing.id },
        data: { revokedAt: new Date() },
      }),
      this.cache.setString(
        cacheKeys.revokedSession(existing.id),
        "1",
        accessTtl
      ),
    ]);

    return { message: "Session signed out." };
  }

  async getAdminMonitorStats() {
    const cacheKey = cacheKeys.adminMonitorStats();
    const cached = await this.cache.get<Record<string, unknown>>(cacheKey);
    if (cached) {
      return cached;
    }

    const todayKey = getTodayDateKey(DEFAULT_TIMEZONE);
    const todayDate = parseCalendarDate(todayKey);
    const startKeyDt = new Date(todayDate.getTime() - 6 * 86_400_000);
    const endDate = new Date(`${todayKey}T23:59:59.999Z`);

    const [
      userCounts,
      requestCounts,
      totalGlobalFoods,
      totalExercises,
      mealsLast7,
      workoutsLast7,
      categoryRows,
    ] = await Promise.all([
      this.prisma.user.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      this.prisma.foodRequest.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      this.prisma.foodItem.count({ where: { isActive: true } }),
      this.prisma.exercise.count({ where: { isActive: true } }),
      this.prisma.mealLog.groupBy({
        by: ["date"],
        where: { date: { gte: startKeyDt, lte: endDate } },
        _count: { _all: true },
      }),
      this.prisma.dailyWorkoutLog.groupBy({
        by: ["date"],
        where: { date: { gte: startKeyDt, lte: endDate }, completed: true },
        _count: { _all: true },
      }),
      this.prisma.mealLog.groupBy({
        by: ["category"],
        _count: { _all: true },
        orderBy: { _count: { category: "desc" } },
        take: 6,
      }),
    ]);

    const statusMap = new Map(
      userCounts.map((r) => [r.status, r._count._all])
    );
    const activeUsers = statusMap.get(UserStatus.ACTIVE) ?? 0;
    const pendingUsers = statusMap.get(UserStatus.PENDING) ?? 0;
    const blockedUsers = statusMap.get(UserStatus.BLOCKED) ?? 0;

    const reqMap = new Map(
      requestCounts.map((r) => [r.status, r._count._all])
    );

    const mealByDay = new Map<string, number>();
    for (const m of mealsLast7) {
      const key = toDateKey(m.date);
      mealByDay.set(key, (mealByDay.get(key) ?? 0) + m._count._all);
    }
    const workoutByDay = new Map<string, number>();
    for (const w of workoutsLast7) {
      const key = toDateKey(w.date);
      workoutByDay.set(key, (workoutByDay.get(key) ?? 0) + w._count._all);
    }

    const dailyActivity: Array<{
      date: string;
      label: string;
      mealsLogged: number;
      workoutsCompleted: number;
    }> = [];

    for (let offset = 6; offset >= 0; offset -= 1) {
      const dt = new Date(todayDate.getTime() - offset * 86_400_000);
      const key = toDateKey(dt);
      const label = dt.toLocaleDateString("en-US", {
        weekday: "short",
        timeZone: "UTC",
      });
      dailyActivity.push({
        date: key,
        label,
        mealsLogged: mealByDay.get(key) ?? 0,
        workoutsCompleted: workoutByDay.get(key) ?? 0,
      });
    }

    const result = {
      overview: {
        totalUsers: activeUsers + pendingUsers + blockedUsers,
        activeUsers,
        pendingUsers,
        blockedUsers,
        totalGlobalFoods,
        pendingFoodRequests: reqMap.get(FoodRequestStatus.PENDING) ?? 0,
        totalExercises,
        totalMealsLoggedToday: mealByDay.get(todayKey) ?? 0,
        totalWorkoutsCompletedToday: workoutByDay.get(todayKey) ?? 0,
      },
      usersByStatus: [
        { status: UserStatus.ACTIVE, count: activeUsers },
        { status: UserStatus.PENDING, count: pendingUsers },
        { status: UserStatus.BLOCKED, count: blockedUsers },
      ],
      requestsByStatus: [
        { status: FoodRequestStatus.PENDING, count: reqMap.get(FoodRequestStatus.PENDING) ?? 0 },
        { status: FoodRequestStatus.APPROVED, count: reqMap.get(FoodRequestStatus.APPROVED) ?? 0 },
        { status: FoodRequestStatus.REJECTED, count: reqMap.get(FoodRequestStatus.REJECTED) ?? 0 },
      ],
      dailyActivity,
      topFoodCategories: categoryRows.map((c) => ({
        category: c.category,
        count: c._count._all,
      })),
    };

    await this.cache.set(cacheKey, result, CACHE_TTL.ADMIN_MONITOR_SECONDS);
    return result;
  }

  async getAdminBadgesStats() {
    const cacheKey = cacheKeys.adminBadgesStats();
    const cached = await this.cache.get<{
      badges: Array<{
        key: string;
        title: string;
        description: string;
        category: "workout" | "calorie" | "perfect" | "metrics";
        tier: "bronze" | "silver" | "gold";
        userCount: number;
      }>;
      totalUsers: number;
    }>(cacheKey);
    if (cached) {
      return cached;
    }

    const [badgeCounts, totalUsers] = await Promise.all([
      this.prisma.userBadge.groupBy({
        by: ["badgeKey"],
        _count: { _all: true },
      }),
      this.prisma.user.count({
        where: { role: Role.USER },
      }),
    ]);

    const countMap = new Map(
      badgeCounts.map((row) => [row.badgeKey, row._count._all])
    );

    const result = {
      badges: MILESTONE_BADGE_CATALOG.map((badge) => ({
        key: badge.key,
        title: badge.title,
        description: badge.description,
        category: badge.category,
        tier: badge.tier,
        userCount: countMap.get(badge.key) ?? 0,
      })),
      totalUsers,
    };

    await this.cache.set(cacheKey, result, CACHE_TTL.ADMIN_BADGES_SECONDS);
    return result;
  }
}
