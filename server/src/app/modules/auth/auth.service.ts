import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { env } from "../../config/env";
import { CACHE_TTL, cacheKeys, type CacheService } from "../../lib/cache";
import {
  AsyncFireAndForgetEmailDispatcher,
  type EmailDispatcher,
} from "../../lib/email-queue";
import {
  sendPasswordChangedEmail,
} from "../../lib/email";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  ServiceUnavailableError,
  TooManyRequestsError,
  UnauthorizedError,
} from "../../lib/errors";
import {
  ALL_AVATAR_IDS,
  type AvatarId,
} from "../../lib/avatars";
import {
  ActivityLevel,
  DEFAULT_TIMEZONE,
  DietaryPreference,
  FitnessGoal,
  Gender,
  Role,
  UserStatus,
  calculateAge,
  calculatePersonalizedRecommendations,
  toDateKey,
} from "../../lib/nutrition";
import {
  generateSecureHexToken,
  hashToken,
  parseExpiryToSeconds,
  safeDigestEqual,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  type AccessTokenPayload,
} from "../../lib/tokens";
import type { PrismaClient } from "../../../generated/prisma/client";
import { AUTH_CODES, AUTH_CONSTANTS, AUTH_MESSAGES } from "./auth.constant";
import type { SettingsService } from "../settings/settings.service";
import type {
  AuthSessionResult,
  IssuedDualTokens,
  IssueTokenUserPayload,
  RegisterBody,
  RegisterResult,
  UserDtoSource,
  UserProfileDTO,
} from "./auth.interface";

export function toUserProfileDTO(user: UserDtoSource): UserProfileDTO {
  const isAdmin = user.role === Role.ADMIN;
  const needsOnboarding = isAdmin
    ? false
    : !user.phoneNumber ||
      !user.dateOfBirth ||
      user.height === null ||
      user.height === undefined ||
      user.weight === null ||
      user.weight === undefined ||
      !user.gender;

  const normalizedAvatar = isAdmin
    ? null
    : user.avatar && (ALL_AVATAR_IDS as readonly string[]).includes(user.avatar)
      ? (user.avatar as AvatarId)
      : null;

  const age = calculateAge(user.dateOfBirth);
  const fitnessGoal =
    (user.fitnessGoal as FitnessGoal | undefined) ?? FitnessGoal.MAINTAIN_WEIGHT;
  const activityLevel =
    (user.activityLevel as ActivityLevel | undefined) ?? ActivityLevel.MODERATE;
  const dietaryPreference =
    (user.dietaryPreference as DietaryPreference | undefined) ??
    DietaryPreference.BALANCED;
  const recommendations = isAdmin
    ? undefined
    : calculatePersonalizedRecommendations({
        weightKg: user.weight,
        heightCm: user.height,
        age,
        gender: (user.gender as Gender | null) ?? null,
        fitnessGoal,
        activityLevel,
        dietaryPreference,
        targetWeightKg: user.targetWeight ?? null,
        dailyCalorieGoalOverride: user.dailyCalorieGoal,
      });

  return {
    id: user.id,
    name: user.name,
    username: isAdmin ? (user.username ?? "Kcalio") : (user.username ?? null),
    email: user.email,
    role: user.role as Role,
    status: (user.status as UserStatus) ?? UserStatus.PENDING,
    isProfilePublic: isAdmin ? false : Boolean(user.isProfilePublic ?? true),
    phoneNumber: user.phoneNumber ?? null,
    dateOfBirth: isAdmin
      ? null
      : user.dateOfBirth
        ? toDateKey(user.dateOfBirth)
        : null,
    age: isAdmin ? null : age,
    height: isAdmin ? null : (user.height ?? null),
    weight: isAdmin ? null : (user.weight ?? null),
    gender: isAdmin ? null : ((user.gender as Gender | null) ?? null),
    avatar: normalizedAvatar,
    dailyCalorieGoal: isAdmin ? null : user.dailyCalorieGoal,
    fitnessGoal: isAdmin ? undefined : fitnessGoal,
    targetWeight: isAdmin ? null : (user.targetWeight ?? null),
    activityLevel: isAdmin ? undefined : activityLevel,
    dietaryPreference: isAdmin ? undefined : dietaryPreference,
    ...(recommendations ? { recommendations } : {}),
    timezone: user.timezone || DEFAULT_TIMEZONE,
    mustChangePassword: Boolean(user.account?.mustChangePassword ?? false),
    needsOnboarding,
    createdAt: user.createdAt?.toISOString(),
    updatedAt: user.updatedAt?.toISOString(),
  };
}

export class AuthService {
  private readonly refreshGraceFallback = new Map<
    string,
    { result: AuthSessionResult; expiresAtMs: number }
  >();

  constructor(
    private readonly prisma: PrismaClient,
    private readonly cache: CacheService,
    private readonly settings?: SettingsService,
    private readonly emailDispatcher: EmailDispatcher = new AsyncFireAndForgetEmailDispatcher()
  ) {}

  private async getRefreshGrace(
    sessionId: string
  ): Promise<AuthSessionResult | null> {
    const cached = await this.cache.get<AuthSessionResult>(
      cacheKeys.refreshGrace(sessionId)
    );
    if (cached) {
      return cached;
    }

    const fallback = this.refreshGraceFallback.get(sessionId);
    if (!fallback) {
      return null;
    }
    if (Date.now() > fallback.expiresAtMs) {
      this.refreshGraceFallback.delete(sessionId);
      return null;
    }
    return fallback.result;
  }

  private async setRefreshGrace(
    sessionId: string,
    result: AuthSessionResult
  ): Promise<void> {
    const expiresAtMs = Date.now() + AUTH_CONSTANTS.REFRESH_GRACE_WINDOW_MS;
    this.refreshGraceFallback.set(sessionId, { result, expiresAtMs });
    if (this.refreshGraceFallback.size > 1000) {
      const now = Date.now();
      for (const [key, entry] of this.refreshGraceFallback.entries()) {
        if (now > entry.expiresAtMs) {
          this.refreshGraceFallback.delete(key);
        }
      }
    }
    await this.cache.set(
      cacheKeys.refreshGrace(sessionId),
      result,
      CACHE_TTL.REFRESH_GRACE_SECONDS
    );
  }

  private async waitForRefreshGrace(
    sessionId: string
  ): Promise<AuthSessionResult | null> {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const graced = await this.getRefreshGrace(sessionId);
      if (graced) {
        return graced;
      }
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    return null;
  }

  private async revokeAllUserSessions(userId: string): Promise<void> {
    const revokedAtMs = Date.now();
    const accessTtl = parseExpiryToSeconds(env.ACCESS_TOKEN_EXPIRES_IN, 3600);
    await Promise.all([
      this.prisma.session.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date(revokedAtMs) },
      }),
      this.prisma.user.update({
        where: { id: userId },
        data: { revokedBefore: new Date(revokedAtMs) },
      }),
      this.cache.setString(
        cacheKeys.revokedBefore(userId),
        String(revokedAtMs),
        accessTtl
      ),
      this.cache.del(cacheKeys.authUser(userId)),
    ]);
  }

  async issueDualTokenSession(
    user: IssueTokenUserPayload,
    userAgent?: string | null,
    issuedAtMs = Date.now(),
    db: Pick<PrismaClient, "session"> = this.prisma
  ): Promise<IssuedDualTokens> {
    const sessionId = crypto.randomUUID();
    const access = await signAccessToken(
      {
        sub: user.id,
        sid: sessionId,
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

    await db.session.create({
      data: {
        id: sessionId,
        tokenHash,
        userId: user.id,
        expiresAt,
        userAgent: userAgent?.slice(0, AUTH_CONSTANTS.USER_AGENT_MAX_LENGTH) ?? null,
      },
    });

    return {
      accessToken: access.token,
      refreshToken: refresh.token,
      accessMaxAge: access.maxAgeSeconds,
      refreshMaxAge: refresh.maxAgeSeconds,
    };
  }

  private async issueSessionRespectingLimit(
    user: IssueTokenUserPayload,
    userAgent?: string | null,
    forceReplaceSessions = false
  ): Promise<IssuedDualTokens> {
    const { tokens, revokedAtMs } = await this.prisma.$transaction(
      async (tx) => {
        if (
          typeof (tx as unknown as { $executeRaw?: unknown }).$executeRaw ===
          "function"
        ) {
          await (
            tx as unknown as {
              $executeRaw: (
                strings: TemplateStringsArray,
                ...values: unknown[]
              ) => Promise<unknown>;
            }
          ).$executeRaw`SELECT 1 FROM "User" WHERE id = ${user.id} FOR UPDATE`;
        }

        const now = new Date();
        const activeSessions = await tx.session.count({
          where: {
            userId: user.id,
            revokedAt: null,
            expiresAt: { gt: now },
          },
        });

        let issuedAtMs = Date.now();
        let nextRevokedAtMs: number | null = null;
        if (activeSessions >= AUTH_CONSTANTS.MAX_ACTIVE_SESSIONS) {
          if (!forceReplaceSessions) {
            throw new ConflictError(
              AUTH_MESSAGES.SESSION_LIMIT_REACHED,
              AUTH_CODES.SESSION_LIMIT_REACHED,
              {
                sessionLimitReached: true,
                activeSessions,
                maxSessions: AUTH_CONSTANTS.MAX_ACTIVE_SESSIONS,
              }
            );
          }

          nextRevokedAtMs = Date.now();
          await Promise.all([
            tx.session.deleteMany({
              where: { userId: user.id },
            }),
            tx.user.update({
              where: { id: user.id },
              data: { revokedBefore: new Date(nextRevokedAtMs) },
            }),
          ]);
          issuedAtMs = nextRevokedAtMs + 1;
        }

        const issued = await this.issueDualTokenSession(
          user,
          userAgent,
          issuedAtMs,
          tx
        );
        return { tokens: issued, revokedAtMs: nextRevokedAtMs };
      }
    );

    if (revokedAtMs !== null) {
      const accessTtl = parseExpiryToSeconds(env.ACCESS_TOKEN_EXPIRES_IN, 3600);
      await Promise.all([
        this.cache.setString(
          cacheKeys.revokedBefore(user.id),
          String(revokedAtMs),
          accessTtl
        ),
        this.cache.del(cacheKeys.authUser(user.id)),
      ]);
    }

    return tokens;
  }

  private async enforceOtpSendLimits(userId: string): Promise<void> {
    const cooldownKey = cacheKeys.otpCooldown(userId);
    const activeCooldown = await this.cache.getString(cooldownKey);
    if (activeCooldown) {
      throw new TooManyRequestsError(
        AUTH_MESSAGES.OTP_RESEND_COOLDOWN,
        "OTP_RESEND_COOLDOWN"
      );
    }

    const sendCountKey = cacheKeys.otpSendCount(userId);
    const rawCount = await this.cache.getString(sendCountKey);
    const currentCount = Number(rawCount ?? "0");
    if (
      Number.isFinite(currentCount) &&
      currentCount >= AUTH_CONSTANTS.MAX_OTP_SENDS_PER_WINDOW
    ) {
      throw new TooManyRequestsError(
        AUTH_MESSAGES.TOO_MANY_OTP_SENDS,
        "TOO_MANY_OTP_SENDS"
      );
    }

    const nextCount = (Number.isFinite(currentCount) ? currentCount : 0) + 1;
    await Promise.all([
      this.cache.setString(
        sendCountKey,
        String(nextCount),
        CACHE_TTL.OTP_SEND_WINDOW_SECONDS
      ),
      this.cache.setString(
        cooldownKey,
        "1",
        CACHE_TTL.OTP_COOLDOWN_SECONDS
      ),
    ]);
  }

  private async createAndSendAccountOtp(
    userId: string,
    email: string,
    name: string,
    purpose: string
  ): Promise<{ devPreview?: string }> {
    const rawOtp = String(crypto.randomInt(100000, 1000000));
    const hashedOtp = hashToken(rawOtp);
    const otpExpiry = new Date(Date.now() + AUTH_CONSTANTS.OTP_EXPIRES_MS);

    await this.prisma.account.update({
      where: { userId },
      data: {
        otp: hashedOtp,
        otpExpiresIn: otpExpiry,
      },
    });

    await this.emailDispatcher.enqueue({
      kind: "otp",
      to: email,
      name,
      otp: rawOtp,
      purpose,
      expiresMinutes: 15,
    });

    return env.NODE_ENV !== "production" ? { devPreview: rawOtp } : {};
  }

  async register(input: RegisterBody): Promise<RegisterResult> {
    const siteSettings = await this.settings?.getSettings();
    if (siteSettings?.maintenanceMode) {
      throw new ServiceUnavailableError(
        "Kcalio is currently undergoing maintenance. Please try again later.",
        "MAINTENANCE_MODE"
      );
    }
    if (siteSettings && !siteSettings.registrationEnabled) {
      throw new ForbiddenError(
        "New registrations are currently disabled by the administrator.",
        "REGISTRATION_DISABLED"
      );
    }

    const email = input.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictError(
        AUTH_MESSAGES.EMAIL_ALREADY_EXISTS,
        AUTH_CODES.EMAIL_ALREADY_EXISTS
      );
    }

    const hashedPassword = await bcrypt.hash(
      input.password,
      AUTH_CONSTANTS.BCRYPT_SALT_ROUNDS
    );
    const rawOtp = String(crypto.randomInt(100000, 1000000));
    const hashedOtp = hashToken(rawOtp);
    const otpExpiry = new Date(Date.now() + AUTH_CONSTANTS.OTP_EXPIRES_MS);

    const createdUser = await this.prisma.user.create({
      data: {
        name: input.name.trim(),
        email,
        role: Role.USER,
        status: UserStatus.PENDING,
        dailyCalorieGoal: siteSettings?.defaultDailyCalorieGoal ?? 2000,
        account: {
          create: {
            password: hashedPassword,
            mustChangePassword: false,
            otp: hashedOtp,
            otpExpiresIn: otpExpiry,
          },
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    await Promise.all([
      this.cache.setString(
        cacheKeys.otpCooldown(createdUser.id),
        "1",
        CACHE_TTL.OTP_COOLDOWN_SECONDS
      ),
      this.cache.setString(
        cacheKeys.otpSendCount(createdUser.id),
        "1",
        CACHE_TTL.OTP_SEND_WINDOW_SECONDS
      ),
    ]);

    await this.emailDispatcher.enqueue({
      kind: "otp",
      to: createdUser.email,
      name: createdUser.name,
      otp: rawOtp,
      purpose: "activate your Kcalio account",
      expiresMinutes: 15,
    });

    return {
      message: AUTH_MESSAGES.REGISTER_SUCCESS,
      requiresOtp: true,
      email: createdUser.email,
      ...(env.NODE_ENV !== "production"
        ? { devPreviewOtp: rawOtp }
        : {}),
    };
  }

  async login(
    emailInput: string,
    password: string,
    userAgent?: string | null,
    forceReplaceSessions = false
  ): Promise<AuthSessionResult> {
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
      // Execute a dummy hash compare so response timing does not leak account existence
      await bcrypt.compare(password, AUTH_CONSTANTS.DUMMY_BCRYPT_HASH);
      throw new UnauthorizedError(AUTH_MESSAGES.INVALID_CREDENTIALS);
    }

    const validPassword = await bcrypt.compare(password, user.account.password);
    if (!validPassword) {
      throw new UnauthorizedError(AUTH_MESSAGES.INVALID_CREDENTIALS);
    }

    const siteSettings = await this.settings?.getSettings();
    if (siteSettings?.maintenanceMode && user.role !== Role.ADMIN) {
      throw new ServiceUnavailableError(
        "Kcalio is currently undergoing maintenance. Please try again later.",
        "MAINTENANCE_MODE"
      );
    }
    if (siteSettings && !siteSettings.loginEnabled && user.role !== Role.ADMIN) {
      throw new ForbiddenError(
        "Sign-in is temporarily disabled by the administrator.",
        "LOGIN_DISABLED"
      );
    }

    if (user.status === UserStatus.BLOCKED) {
      throw new ForbiddenError(
        AUTH_MESSAGES.ACCOUNT_BLOCKED,
        AUTH_CODES.ACCOUNT_BLOCKED
      );
    }

    if (user.status === UserStatus.PENDING) {
      await this.enforceOtpSendLimits(user.id);
      const otpMail = await this.createAndSendAccountOtp(
        user.id,
        user.email,
        user.name,
        "verify and activate your Kcalio account"
      );
      throw new ForbiddenError(
        AUTH_MESSAGES.OTP_REQUIRED,
        AUTH_CODES.OTP_REQUIRED,
        {
          requiresOtp: true,
          email: user.email,
          ...(env.NODE_ENV !== "production" && otpMail.devPreview
            ? { devPreviewOtp: otpMail.devPreview }
            : {}),
        }
      );
    }

    const tokens = await this.issueSessionRespectingLimit(
      {
        id: user.id,
        email: user.email,
        role: user.role as Role,
        name: user.name,
        mustChangePassword: user.account.mustChangePassword,
      },
      userAgent,
      forceReplaceSessions
    );

    const profile = toUserProfileDTO(user);
    await this.cache.set(
      cacheKeys.userProfile(user.id),
      profile,
      CACHE_TTL.USER_PROFILE_SECONDS
    );

    return { user: profile, tokens };
  }

  private async verifyAccountOtpWithLockout(
    userId: string,
    accountId: string,
    storedOtp: string | null,
    storedExpiry: Date | null,
    storedAttempts: number,
    rawOtp: string
  ): Promise<void> {
    if (!storedOtp || !storedExpiry || storedExpiry <= new Date()) {
      throw new BadRequestError(
        AUTH_MESSAGES.INVALID_OTP,
        AUTH_CODES.INVALID_OTP
      );
    }

    const attemptsKey = cacheKeys.otpAttempts(userId);
    const cachedAttempts = Number(
      (await this.cache.getString(attemptsKey)) ?? "0"
    );
    const currentAttempts = Math.max(
      storedAttempts,
      Number.isFinite(cachedAttempts) ? cachedAttempts : 0
    );

    if (currentAttempts >= AUTH_CONSTANTS.MAX_OTP_ATTEMPTS) {
      await Promise.all([
        this.prisma.account.update({
          where: { id: accountId },
          data: {
            otp: null,
            otpExpiresIn: null,
            otpAttempts: AUTH_CONSTANTS.MAX_OTP_ATTEMPTS,
          },
        }),
        this.cache.setString(
          attemptsKey,
          String(AUTH_CONSTANTS.MAX_OTP_ATTEMPTS),
          CACHE_TTL.OTP_ATTEMPTS_SECONDS
        ),
      ]);
      throw new BadRequestError(
        AUTH_MESSAGES.TOO_MANY_OTP_ATTEMPTS,
        AUTH_CODES.INVALID_OTP
      );
    }

    const hashedOtp = hashToken(rawOtp);
    if (!safeDigestEqual(storedOtp, hashedOtp)) {
      const updatedAccount = await this.prisma.account.update({
        where: { id: accountId },
        data: { otpAttempts: { increment: 1 } },
        select: { otpAttempts: true },
      });
      const nextAttempts = Math.max(currentAttempts + 1, updatedAccount?.otpAttempts ?? 0);

      if (nextAttempts >= AUTH_CONSTANTS.MAX_OTP_ATTEMPTS) {
        await Promise.all([
          this.prisma.account.update({
            where: { id: accountId },
            data: {
              otp: null,
              otpExpiresIn: null,
              otpAttempts: AUTH_CONSTANTS.MAX_OTP_ATTEMPTS,
            },
          }),
          this.cache.setString(
            attemptsKey,
            String(AUTH_CONSTANTS.MAX_OTP_ATTEMPTS),
            CACHE_TTL.OTP_ATTEMPTS_SECONDS
          ),
        ]);
        throw new BadRequestError(
          AUTH_MESSAGES.TOO_MANY_OTP_ATTEMPTS,
          AUTH_CODES.INVALID_OTP
        );
      }

      await this.cache.setString(
        attemptsKey,
        String(nextAttempts),
        CACHE_TTL.OTP_ATTEMPTS_SECONDS
      );
      throw new BadRequestError(
        AUTH_MESSAGES.INVALID_OTP,
        AUTH_CODES.INVALID_OTP
      );
    }

    await Promise.all([
      this.prisma.account.update({
        where: { id: accountId },
        data: { otpAttempts: 0 },
      }),
      this.cache.del(attemptsKey),
    ]);
  }

  async verifyOtp(
    emailInput: string,
    otp: string,
    userAgent?: string | null,
    forceReplaceSessions = false
  ): Promise<AuthSessionResult> {
    const email = emailInput.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        account: {
          select: {
            id: true,
            otp: true,
            otpExpiresIn: true,
            otpAttempts: true,
            mustChangePassword: true,
          },
        },
      },
    });

    if (!user || !user.account) {
      throw new BadRequestError(
        AUTH_MESSAGES.INVALID_OTP,
        AUTH_CODES.INVALID_OTP
      );
    }

    if (user.status === UserStatus.BLOCKED) {
      throw new ForbiddenError(
        AUTH_MESSAGES.ACCOUNT_BLOCKED,
        AUTH_CODES.ACCOUNT_BLOCKED
      );
    }

    if (user.status !== UserStatus.PENDING) {
      throw new BadRequestError(
        AUTH_MESSAGES.INVALID_OTP,
        AUTH_CODES.INVALID_OTP
      );
    }

    const siteSettings = await this.settings?.getSettings();
    if (siteSettings?.maintenanceMode && user.role !== Role.ADMIN) {
      throw new ServiceUnavailableError(
        "Kcalio is currently undergoing maintenance. Please try again later.",
        "MAINTENANCE_MODE"
      );
    }
    if (siteSettings && !siteSettings.loginEnabled && user.role !== Role.ADMIN) {
      throw new ForbiddenError(
        "Sign-in is temporarily disabled by the administrator.",
        "LOGIN_DISABLED"
      );
    }

    await this.verifyAccountOtpWithLockout(
      user.id,
      user.account.id,
      user.account.otp,
      user.account.otpExpiresIn,
      user.account.otpAttempts,
      otp
    );

    const wasPending = user.status === UserStatus.PENDING;
    const [updatedUser] = await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: { status: UserStatus.ACTIVE },
        include: {
          account: {
            select: { mustChangePassword: true },
          },
        },
      }),
      this.prisma.account.update({
        where: { id: user.account.id },
        data: {
          otp: null,
          otpExpiresIn: null,
          otpAttempts: 0,
        },
      }),
    ]);

    const tokens = await this.issueSessionRespectingLimit(
      {
        id: updatedUser.id,
        email: updatedUser.email,
        role: updatedUser.role as Role,
        name: updatedUser.name,
        mustChangePassword: updatedUser.account?.mustChangePassword ?? false,
      },
      userAgent,
      forceReplaceSessions
    );

    const profile = toUserProfileDTO(updatedUser);
    await Promise.all([
      this.cache.set(
        cacheKeys.userProfile(profile.id),
        profile,
        CACHE_TTL.USER_PROFILE_SECONDS
      ),
      this.cache.del(cacheKeys.authUser(profile.id)),
    ]);

    if (wasPending) {
      await this.emailDispatcher
        .enqueue({
          kind: "welcome",
          to: profile.email,
          name: profile.name,
          dailyCalorieGoal: profile.dailyCalorieGoal ?? 2000,
        })
        .catch(() => undefined);
    }

    return { user: profile, tokens };
  }

  async refresh(
    rawRefreshToken: string | undefined,
    userAgent?: string | null
  ): Promise<AuthSessionResult> {
    if (!rawRefreshToken) {
      throw new UnauthorizedError(AUTH_MESSAGES.MISSING_REFRESH_TOKEN);
    }

    const payload = await verifyRefreshToken(rawRefreshToken);
    if (!payload) {
      throw new UnauthorizedError(AUTH_MESSAGES.INVALID_REFRESH_TOKEN);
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

    if (
      !existingSession ||
      !safeDigestEqual(existingSession.tokenHash, tokenHash)
    ) {
      throw new UnauthorizedError(AUTH_MESSAGES.INVALID_REFRESH_TOKEN);
    }

    if (existingSession.expiresAt <= new Date()) {
      throw new UnauthorizedError(AUTH_MESSAGES.INVALID_REFRESH_TOKEN);
    }

    if (existingSession.user.status === UserStatus.BLOCKED) {
      await this.prisma.session.deleteMany({
        where: { userId: existingSession.userId },
      });
      throw new ForbiddenError(
        AUTH_MESSAGES.ACCOUNT_BLOCKED,
        AUTH_CODES.ACCOUNT_BLOCKED
      );
    }

    if (existingSession.user.status !== UserStatus.ACTIVE) {
      await this.prisma.session.deleteMany({
        where: { userId: existingSession.userId },
      });
      throw new UnauthorizedError(AUTH_MESSAGES.OTP_REQUIRED);
    }

    if (existingSession.revokedAt !== null) {
      const withinGrace =
        Date.now() - existingSession.revokedAt.getTime() <=
        AUTH_CONSTANTS.REFRESH_GRACE_WINDOW_MS;
      if (withinGrace) {
        const graced = await this.waitForRefreshGrace(existingSession.id);
        if (graced) {
          return graced;
        }
      }
      await this.revokeAllUserSessions(existingSession.userId);
      throw new UnauthorizedError(AUTH_MESSAGES.REVOKED_REFRESH_TOKEN);
    }

    const now = new Date();
    const rotated = await this.prisma.session.updateMany({
      where: {
        id: existingSession.id,
        tokenHash,
        revokedAt: null,
        expiresAt: { gt: now },
      },
      data: { revokedAt: now },
    });

    if (rotated.count === 0) {
      const graced = await this.waitForRefreshGrace(existingSession.id);
      if (graced) {
        return graced;
      }
      await this.revokeAllUserSessions(existingSession.userId);
      throw new UnauthorizedError(AUTH_MESSAGES.REVOKED_REFRESH_TOKEN);
    }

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

    const result: AuthSessionResult = { user: profile, tokens };

    await Promise.all([
      this.setRefreshGrace(existingSession.id, result),
      this.cache.set(
        cacheKeys.userProfile(profile.id),
        profile,
        CACHE_TTL.USER_PROFILE_SECONDS
      ),
    ]);

    return result;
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
        status: true,
        account: { select: { id: true } },
      },
    });

    if (!user || !user.account || user.status === UserStatus.BLOCKED) {
      return { message: AUTH_MESSAGES.FORGOT_PASSWORD_SENT };
    }

    await this.enforceOtpSendLimits(user.id);

    const rawToken = generateSecureHexToken(32);
    const hashedToken = hashToken(rawToken);
    const expiry = new Date(Date.now() + AUTH_CONSTANTS.RESET_TOKEN_EXPIRES_MS);

    const rawOtp = String(crypto.randomInt(100000, 1000000));
    const hashedOtp = hashToken(rawOtp);
    const otpExpiry = new Date(Date.now() + AUTH_CONSTANTS.OTP_EXPIRES_MS);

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

    await this.emailDispatcher.enqueue({
      kind: "password-reset",
      to: user.email,
      name: user.name,
      resetUrl,
      otp: rawOtp,
    });

    if (env.NODE_ENV !== "production") {
      return {
        message: AUTH_MESSAGES.FORGOT_PASSWORD_SENT,
        devPreviewUrl: resetUrl,
      };
    }

    return { message: AUTH_MESSAGES.FORGOT_PASSWORD_SENT };
  }

  async requestOtp(emailInput: string): Promise<{
    message: string;
    devPreviewOtp?: string;
  }> {
    const email = emailInput.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        status: true,
        account: { select: { id: true } },
      },
    });

    if (!user || !user.account || user.status !== UserStatus.PENDING) {
      return { message: AUTH_MESSAGES.OTP_SENT };
    }

    await this.enforceOtpSendLimits(user.id);

    const rawOtp = String(crypto.randomInt(100000, 1000000));
    const hashedOtp = hashToken(rawOtp);
    const otpExpiry = new Date(Date.now() + AUTH_CONSTANTS.OTP_EXPIRES_MS);

    await this.prisma.account.update({
      where: { userId: user.id },
      data: {
        otp: hashedOtp,
        otpExpiresIn: otpExpiry,
      },
    });

    await this.emailDispatcher.enqueue({
      kind: "otp",
      to: user.email,
      name: user.name,
      otp: rawOtp,
      purpose: "activate your Kcalio account",
      expiresMinutes: 15,
    });

    if (env.NODE_ENV !== "production") {
      return {
        message: AUTH_MESSAGES.OTP_SENT,
        devPreviewOtp: rawOtp,
      };
    }

    return { message: AUTH_MESSAGES.OTP_SENT };
  }

  private async commitPasswordUpdate(
    accountId: string,
    userId: string,
    newPassword: string,
    userEmail?: string,
    userName?: string
  ): Promise<void> {
    const hashedPassword = await bcrypt.hash(
      newPassword,
      AUTH_CONSTANTS.BCRYPT_SALT_ROUNDS
    );
    const revokedAtMs = Date.now();
    const accessTtl = parseExpiryToSeconds(env.ACCESS_TOKEN_EXPIRES_IN, 3600);

    await this.prisma.$transaction([
      this.prisma.account.update({
        where: { id: accountId },
        data: {
          password: hashedPassword,
          resetToken: null,
          resetTokenExpiry: null,
          otp: null,
          otpExpiresIn: null,
          otpAttempts: 0,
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

    await Promise.all([
      this.cache.setString(
        cacheKeys.revokedBefore(userId),
        String(revokedAtMs),
        accessTtl
      ),
      this.cache.del(cacheKeys.userProfile(userId)),
      this.cache.del(cacheKeys.authUser(userId)),
    ]);

    if (userEmail) {
      void sendPasswordChangedEmail({
        to: userEmail,
        name: userName ?? "",
      }).catch(() => undefined);
    }
  }

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    const hashedToken = hashToken(token);
    const account = await this.prisma.account.findFirst({
      where: {
        resetToken: hashedToken,
        resetTokenExpiry: { gt: new Date() },
      },
      select: {
        id: true,
        userId: true,
        user: { select: { email: true, name: true, status: true } },
      },
    });

    if (!account || account.user?.status === UserStatus.BLOCKED) {
      throw new BadRequestError(AUTH_MESSAGES.INVALID_RESET_TOKEN);
    }

    await this.commitPasswordUpdate(
      account.id,
      account.userId,
      newPassword,
      account.user?.email,
      account.user?.name
    );

    return {
      message: AUTH_MESSAGES.PASSWORD_RESET_SUCCESS,
    };
  }

  async resetPasswordWithOtp(
    emailInput: string,
    otp: string,
    newPassword: string
  ): Promise<{ message: string }> {
    const email = emailInput.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        status: true,
        account: {
          select: {
            id: true,
            otp: true,
            otpExpiresIn: true,
            otpAttempts: true,
          },
        },
      },
    });

    if (!user || !user.account || user.status === UserStatus.BLOCKED) {
      throw new BadRequestError(AUTH_MESSAGES.INVALID_OTP);
    }

    await this.verifyAccountOtpWithLockout(
      user.id,
      user.account.id,
      user.account.otp,
      user.account.otpExpiresIn,
      user.account.otpAttempts,
      otp
    );

    await this.commitPasswordUpdate(
      user.account.id,
      user.id,
      newPassword,
      user.email,
      user.name
    );

    return {
      message: AUTH_MESSAGES.PASSWORD_RESET_SUCCESS,
    };
  }
}
