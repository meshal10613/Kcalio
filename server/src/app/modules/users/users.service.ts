import bcrypt from "bcryptjs";
import { env } from "../../config/env";
import { CACHE_TTL, cacheKeys, type CacheService } from "../../lib/cache";
import { BadRequestError, NotFoundError } from "../../lib/errors";
import { parseCalendarDate, type Role } from "../../lib/nutrition";
import { parseExpiryToSeconds } from "../../lib/tokens";
import type { PrismaClient } from "../../generated/prisma/client";
import type { UserProfileDTO } from "../auth/auth.schemas";
import { AuthService, toUserProfileDTO, type IssuedDualTokens } from "../auth/auth.service";
import type { UpdateProfileBody } from "./users.schemas";

const USER_PUBLIC_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  avatarUrl: true,
  phoneNumber: true,
  dateOfBirth: true,
  height: true,
  weight: true,
  gender: true,
  dailyCalorieGoal: true,
  createdAt: true,
  updatedAt: true,
  account: {
    select: {
      mustChangePassword: true,
    },
  },
} as const;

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
      throw new NotFoundError("User not found.");
    }

    const dto = toUserProfileDTO(user);
    await this.cache.set(cacheKey, dto, CACHE_TTL.USER_PROFILE_SECONDS);
    return dto;
  }

  async updateProfile(userId: string, input: UpdateProfileBody): Promise<UserProfileDTO> {
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        name: input.name,
        dailyCalorieGoal: input.dailyCalorieGoal,
        avatarUrl:
          input.avatarUrl !== undefined ? input.avatarUrl || null : undefined,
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
      },
      select: USER_PUBLIC_SELECT,
    });

    const dto = toUserProfileDTO(updated);

    await Promise.all([
      this.cache.set(cacheKeys.userProfile(userId), dto, CACHE_TTL.USER_PROFILE_SECONDS),
      this.cache.delByPrefix(cacheKeys.dashboardStatsPrefix(userId)),
    ]);

    return dto;
  }

  async changePasswordForced(
    userId: string,
    newPassword: string,
    userAgent?: string | null
  ): Promise<{ message: string; tokens: IssuedDualTokens }> {
    const hashedPassword = await bcrypt.hash(newPassword, 12);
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

    const updatedUser = await this.prisma.user.findUnique({
      where: { id: userId },
      select: USER_PUBLIC_SELECT,
    });

    if (!updatedUser) {
      throw new NotFoundError("User not found.");
    }

    await Promise.all([
      this.cache.setString(cacheKeys.revokedBefore(userId), String(revokedAtMs), accessTtl),
      this.cache.set(
        cacheKeys.userProfile(userId),
        toUserProfileDTO(updatedUser),
        CACHE_TTL.USER_PROFILE_SECONDS
      ),
    ]);

    const tokens = await this.authService.issueDualTokenSession(
      {
        id: updatedUser.id,
        email: updatedUser.email,
        role: updatedUser.role as Role,
        name: updatedUser.name,
        mustChangePassword: false,
      },
      userAgent,
      revokedAtMs + 1
    );

    return {
      message: "Password updated successfully.",
      tokens,
    };
  }

  async changePasswordVoluntary(
    userId: string,
    currentPassword: string,
    newPassword: string,
    userAgent?: string | null
  ): Promise<{ message: string; tokens: IssuedDualTokens }> {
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
      throw new NotFoundError("User not found.");
    }

    const matches = await bcrypt.compare(currentPassword, userWithSecret.account.password);
    if (!matches) {
      throw new BadRequestError("Current password is incorrect.");
    }

    const newHashedPassword = await bcrypt.hash(newPassword, 12);
    const revokedAtMs = Date.now();
    const accessTtl = parseExpiryToSeconds(env.ACCESS_TOKEN_EXPIRES_IN, 3600);

    await this.prisma.$transaction([
      this.prisma.account.update({
        where: { userId },
        data: {
          password: newHashedPassword,
          mustChangePassword: false,
        },
      }),
      this.prisma.session.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date(revokedAtMs) },
      }),
    ]);

    const safeProfile = toUserProfileDTO({
      ...userWithSecret,
      account: { mustChangePassword: false },
    });

    await Promise.all([
      this.cache.setString(cacheKeys.revokedBefore(userId), String(revokedAtMs), accessTtl),
      this.cache.set(
        cacheKeys.userProfile(userId),
        safeProfile,
        CACHE_TTL.USER_PROFILE_SECONDS
      ),
    ]);

    const tokens = await this.authService.issueDualTokenSession(
      {
        id: safeProfile.id,
        email: safeProfile.email,
        role: safeProfile.role,
        name: safeProfile.name,
        mustChangePassword: false,
      },
      userAgent,
      revokedAtMs + 1
    );

    return {
      message: "Password changed successfully.",
      tokens,
    };
  }
}
