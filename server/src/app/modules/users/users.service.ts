import bcrypt from "bcryptjs";
import { env } from "../../config/env";
import { CACHE_TTL, cacheKeys, type CacheService } from "../../lib/cache";
import { sendPasswordChangedEmail } from "../../lib/email";
import {
  ALL_AVATAR_IDS,
  getDefaultAvatarForGender,
  isAvatarValidForGender,
  type AvatarId,
} from "../../lib/avatars";
import { BadRequestError, NotFoundError } from "../../lib/errors";
import {
  calculateAge,
  calculateBmi,
  calculateBmr,
  getTodayDateKey,
  parseCalendarDate,
  toDateKey,
  type Gender,
  type Role,
  type UserStatus,
} from "../../lib/nutrition";
import { parseExpiryToSeconds } from "../../lib/tokens";
import type { PrismaClient } from "../../generated/prisma/client";
import { AUTH_CONSTANTS } from "../auth/auth.constant";
import type { UserProfileDTO } from "../auth/auth.interface";
import { AuthService, toUserProfileDTO } from "../auth/auth.service";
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
    private readonly authService: AuthService
  ) {}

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

    const dto = toUserProfileDTO(user);
    await this.cache.set(cacheKey, dto, CACHE_TTL.USER_PROFILE_SECONDS);
    return dto;
  }

  async updateProfile(
    userId: string,
    input: UpdateProfileBody
  ): Promise<UserProfileDTO> {
    let nextAvatar: string | null | undefined = input.avatar;

    if (input.avatar !== undefined || input.gender !== undefined) {
      const existing = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { gender: true, avatar: true },
      });
      if (!existing) {
        throw new NotFoundError(USERS_MESSAGES.USER_NOT_FOUND);
      }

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

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        name: input.name,
        dailyCalorieGoal: input.dailyCalorieGoal,
        phoneNumber:
          input.phoneNumber !== undefined ? input.phoneNumber || null : undefined,
        dateOfBirth:
          input.dateOfBirth !== undefined
            ? input.dateOfBirth
              ? parseCalendarDate(input.dateOfBirth)
              : null
            : undefined,
        height: input.height !== undefined ? input.height : undefined,
        weight: input.weight !== undefined ? input.weight : undefined,
        gender: input.gender !== undefined ? input.gender : undefined,
        avatar: nextAvatar,
      },
      select: USER_PUBLIC_SELECT,
    });

    if (updated.height !== null && updated.weight !== null) {
      const todayUtc = parseCalendarDate(getTodayDateKey());
      const age = calculateAge(updated.dateOfBirth);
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

    const dto = toUserProfileDTO(updated);

    await Promise.all([
      this.cache.set(
        cacheKeys.userProfile(userId),
        dto,
        CACHE_TTL.USER_PROFILE_SECONDS
      ),
      this.cache.delByPrefix(cacheKeys.dashboardStatsPrefix(userId)),
      this.cache.delByPrefix(cacheKeys.bodyMetricsPrefix(userId)),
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
      select: USER_PUBLIC_SELECT,
    });

    if (!existingUser) {
      throw new NotFoundError(USERS_MESSAGES.USER_NOT_FOUND);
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

  async listUsersAdmin(): Promise<AdminUserSummaryDTO[]> {
    const now = new Date();
    const users = await this.prisma.user.findMany({
      orderBy: { createdAt: "desc" },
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

    return users.map((u) => toAdminUserSummaryDTO(u));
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
        data: { status },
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
      this.cache.del(cacheKeys.userProfile(targetUserId)),
    ]);

    return {
      message: USERS_MESSAGES.STATUS_UPDATED,
      deletedSessions: deletedSessionsRes.count,
      user: toAdminUserSummaryDTO(updatedUser, 0),
    };
  }
}
