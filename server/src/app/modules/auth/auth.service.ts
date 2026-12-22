import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { env } from "../../config/env";
import { CACHE_TTL, cacheKeys, type CacheService } from "../../lib/cache";
import { sendPasswordResetEmail } from "../../lib/email";
import { BadRequestError, UnauthorizedError } from "../../lib/errors";
import {
  calculateAge,
  toDateKey,
  type Gender,
  type Role,
} from "../../lib/nutrition";
import {
  generateSecureHexToken,
  hashToken,
  parseExpiryToSeconds,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  type AccessTokenPayload,
} from "../../lib/tokens";
import type { PrismaClient } from "../../generated/prisma/client";
import type { UserProfileDTO } from "./auth.schemas";

export interface IssuedDualTokens {
  accessToken: string;
  refreshToken: string;
  accessMaxAge: number;
  refreshMaxAge: number;
}

export function toUserProfileDTO(user: {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarUrl: string | null;
  phoneNumber: string | null;
  dateOfBirth: Date | null;
  height: number | null;
  weight: number | null;
  gender: string | null;
  dailyCalorieGoal: number;
  createdAt?: Date;
  updatedAt?: Date;
  account?: { mustChangePassword: boolean } | null;
}): UserProfileDTO {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as Role,
    avatarUrl: user.avatarUrl,
    phoneNumber: user.phoneNumber ?? null,
    dateOfBirth: user.dateOfBirth ? toDateKey(user.dateOfBirth) : null,
    age: calculateAge(user.dateOfBirth),
    height: user.height ?? null,
    weight: user.weight ?? null,
    gender: (user.gender as Gender | null) ?? null,
    dailyCalorieGoal: user.dailyCalorieGoal,
    mustChangePassword: Boolean(user.account?.mustChangePassword ?? false),
    createdAt: user.createdAt?.toISOString(),
    updatedAt: user.updatedAt?.toISOString(),
  };
}

export class AuthService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly cache: CacheService
  ) {}

  async issueDualTokenSession(
    user: {
      id: string;
      email: string;
      role: Role;
      name?: string;
      mustChangePassword?: boolean;
    },
    userAgent?: string | null,
    issuedAtMs = Date.now()
  ): Promise<IssuedDualTokens> {
    const sessionId = crypto.randomUUID();
    const access = await signAccessToken(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
        mustChangePassword: Boolean(user.mustChangePassword),
      },
      issuedAtMs
    );

    const refresh = await signRefreshToken({
      sub: user.id,
      tokenId: sessionId,
    });

    const tokenHash = hashToken(refresh.token);
    const expiresAt = new Date(Date.now() + refresh.maxAgeSeconds * 1000);

    await this.prisma.session.create({
      data: {
        id: sessionId,
        tokenHash,
        userId: user.id,
        expiresAt,
        userAgent: userAgent?.slice(0, 500) ?? null,
      },
    });

    return {
      accessToken: access.token,
      refreshToken: refresh.token,
      accessMaxAge: access.maxAgeSeconds,
      refreshMaxAge: refresh.maxAgeSeconds,
    };
  }

  async login(
    emailInput: string,
    password: string,
    userAgent?: string | null
  ): Promise<{ user: UserProfileDTO; tokens: IssuedDualTokens }> {
    const email = emailInput.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        account: {
          select: {
            password: true,
            mustChangePassword: true,
          },
        },
      },
    });

    if (!user || !user.account) {
      throw new UnauthorizedError("Invalid email or password.");
    }

    const validPassword = await bcrypt.compare(password, user.account.password);
    if (!validPassword) {
      throw new UnauthorizedError("Invalid email or password.");
    }

    const profile = toUserProfileDTO(user);
    const tokens = await this.issueDualTokenSession(
      {
        id: user.id,
        email: user.email,
        role: user.role as Role,
        name: user.name,
        mustChangePassword: user.account.mustChangePassword,
      },
      userAgent
    );

    await this.cache.set(
      cacheKeys.userProfile(user.id),
      profile,
      CACHE_TTL.USER_PROFILE_SECONDS
    );

    return { user: profile, tokens };
  }

  async refresh(
    rawRefreshToken: string | undefined,
    userAgent?: string | null
  ): Promise<{ user: UserProfileDTO; tokens: IssuedDualTokens }> {
    if (!rawRefreshToken) {
      throw new UnauthorizedError("Refresh token is missing.");
    }

    const payload = await verifyRefreshToken(rawRefreshToken);
    if (!payload) {
      throw new UnauthorizedError("Refresh token invalid or expired.");
    }

    const tokenHash = hashToken(rawRefreshToken);
    const existingSession = await this.prisma.session.findFirst({
      where: {
        id: payload.tokenId,
        tokenHash,
        userId: payload.sub,
      },
      include: {
        user: {
          include: {
            account: {
              select: {
                mustChangePassword: true,
              },
            },
          },
        },
      },
    });

    if (!existingSession) {
      throw new UnauthorizedError("Refresh token invalid or expired.");
    }

    // Reuse detection: if an already-revoked session token is replayed, revoke all user sessions
    if (existingSession.revokedAt !== null) {
      const revokedAtMs = Date.now();
      const accessTtl = parseExpiryToSeconds(env.ACCESS_TOKEN_EXPIRES_IN, 3600);
      await Promise.all([
        this.prisma.session.updateMany({
          where: { userId: existingSession.userId, revokedAt: null },
          data: { revokedAt: new Date(revokedAtMs) },
        }),
        this.cache.setString(
          cacheKeys.revokedBefore(existingSession.userId),
          String(revokedAtMs),
          accessTtl
        ),
      ]);
      throw new UnauthorizedError("Refresh token has been revoked.");
    }

    if (existingSession.expiresAt <= new Date()) {
      throw new UnauthorizedError("Refresh token invalid or expired.");
    }

    await this.prisma.session.update({
      where: { id: existingSession.id },
      data: { revokedAt: new Date() },
    });

    const profile = toUserProfileDTO(existingSession.user);
    const tokens = await this.issueDualTokenSession(
      {
        id: profile.id,
        email: profile.email,
        role: profile.role,
        name: profile.name,
        mustChangePassword: profile.mustChangePassword,
      },
      userAgent
    );

    await this.cache.set(
      cacheKeys.userProfile(profile.id),
      profile,
      CACHE_TTL.USER_PROFILE_SECONDS
    );

    return { user: profile, tokens };
  }

  async logout(
    rawRefreshToken?: string,
    accessPayload?: AccessTokenPayload | null
  ): Promise<void> {
    const ops: Array<Promise<unknown>> = [];

    if (rawRefreshToken) {
      const tokenHash = hashToken(rawRefreshToken);
      ops.push(
        this.prisma.session.updateMany({
          where: { tokenHash, revokedAt: null },
          data: { revokedAt: new Date() },
        })
      );
    }

    if (accessPayload?.jti) {
      const nowSec = Math.floor(Date.now() / 1000);
      const remainingTtl = accessPayload.exp
        ? Math.max(1, accessPayload.exp - nowSec)
        : parseExpiryToSeconds(env.ACCESS_TOKEN_EXPIRES_IN, 3600);
      ops.push(
        this.cache.setString(
          cacheKeys.revokedAccessJti(accessPayload.jti),
          "1",
          remainingTtl
        )
      );
    }

    await Promise.all(ops);
  }

  async forgotPassword(emailInput: string): Promise<{
    message: string;
    devPreviewUrl?: string;
  }> {
    const email = emailInput.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        account: { select: { id: true } },
      },
    });

    const message =
      "If an account exists for this email, password reset instructions have been sent.";

    if (!user || !user.account) {
      return { message };
    }

    const rawToken = generateSecureHexToken(32);
    const hashedToken = hashToken(rawToken);
    const expiry = new Date(Date.now() + 30 * 60 * 1000);

    const rawOtp = String(crypto.randomInt(100000, 1000000));
    const hashedOtp = hashToken(rawOtp);
    const otpExpiry = new Date(Date.now() + 15 * 60 * 1000);

    await this.prisma.account.update({
      where: { userId: user.id },
      data: {
        resetToken: hashedToken,
        resetTokenExpiry: expiry,
        otp: hashedOtp,
        otpExpiresIn: otpExpiry,
      },
    });

    const clientBase = env.CLIENT_URL.replace(/\/+$/, "");
    const resetUrl = `${clientBase}/reset-password?token=${rawToken}`;

    const mailResult = await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl,
    });

    if (env.NODE_ENV !== "production" && mailResult.devPreview) {
      return {
        message,
        devPreviewUrl: mailResult.devPreview,
      };
    }

    return { message };
  }

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    const hashedToken = hashToken(token);
    const account = await this.prisma.account.findFirst({
      where: {
        resetToken: hashedToken,
        resetTokenExpiry: { gt: new Date() },
      },
      select: { id: true, userId: true },
    });

    if (!account) {
      throw new BadRequestError("Reset token is invalid or has expired.");
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    const revokedAtMs = Date.now();
    const accessTtl = parseExpiryToSeconds(env.ACCESS_TOKEN_EXPIRES_IN, 3600);

    await this.prisma.$transaction([
      this.prisma.account.update({
        where: { id: account.id },
        data: {
          password: hashedPassword,
          resetToken: null,
          resetTokenExpiry: null,
          otp: null,
          otpExpiresIn: null,
          mustChangePassword: false,
        },
      }),
      this.prisma.session.updateMany({
        where: { userId: account.userId, revokedAt: null },
        data: { revokedAt: new Date(revokedAtMs) },
      }),
    ]);

    await Promise.all([
      this.cache.setString(
        cacheKeys.revokedBefore(account.userId),
        String(revokedAtMs),
        accessTtl
      ),
      this.cache.del(cacheKeys.userProfile(account.userId)),
    ]);

    return {
      message: "Your password has been reset. You can now sign in.",
    };
  }
}
