import type { FastifyReply, FastifyRequest } from "fastify";
import type { PrismaClient } from "../../generated/prisma/client";
import { CACHE_TTL, cacheKeys, type CacheService } from "../lib/cache";
import {
  ForbiddenError,
  ServiceUnavailableError,
  UnauthorizedError,
} from "../lib/errors";
import type { SettingsService } from "../modules/settings/settings.service";
import { Role, UserStatus } from "../lib/nutrition";
import {
  ACCESS_TOKEN_COOKIE,
  verifyAccessToken,
  type AccessTokenPayload,
} from "../lib/tokens";

declare module "fastify" {
  interface FastifyRequest {
    authUser?: AccessTokenPayload;
    verifiedToken?: AccessTokenPayload | null;
    siteSettingsChecked?: boolean;
  }
}

export async function resolveVerifiedAccessToken(
  request: FastifyRequest
): Promise<AccessTokenPayload | null> {
  if (request.verifiedToken !== undefined) {
    return request.verifiedToken;
  }
  const rawToken = extractAccessToken(request);
  const payload = rawToken ? await verifyAccessToken(rawToken) : null;
  request.verifiedToken = payload;
  return payload;
}

export function extractAccessToken(request: FastifyRequest): string | undefined {
  const cookieToken = request.cookies?.[ACCESS_TOKEN_COOKIE];
  if (cookieToken) {
    return cookieToken;
  }

  const authHeader = request.headers.authorization;
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }

  return undefined;
}

interface CachedAuthUser {
  status: string;
  role: string;
  revokedBeforeMs: number | null;
  mustChangePassword: boolean;
}

export function createAuthGuards(
  cache: CacheService,
  prisma: PrismaClient,
  settings?: SettingsService
) {
  async function authenticate(request: FastifyRequest, _reply: FastifyReply): Promise<void> {
    const payload = await resolveVerifiedAccessToken(request);
    if (!payload) {
      throw new UnauthorizedError("Unauthorized");
    }

    const [revokedJti, revokedSession, revokedBeforeRaw, cachedAuthUser] =
      await Promise.all([
        cache.getString(cacheKeys.revokedAccessJti(payload.jti)),
        payload.sid
          ? cache.getString(cacheKeys.revokedSession(payload.sid))
          : Promise.resolve(null),
        cache.getString(cacheKeys.revokedBefore(payload.sub)),
        cache.get<CachedAuthUser>(cacheKeys.authUser(payload.sub)),
      ]);

    if (revokedJti || revokedSession) {
      throw new UnauthorizedError("Session token has been revoked.");
    }

    if (revokedBeforeRaw) {
      const revokedBeforeMs = Number(revokedBeforeRaw);
      if (Number.isFinite(revokedBeforeMs) && payload.iatMs <= revokedBeforeMs) {
        throw new UnauthorizedError("Session invalidated after credential or status change.");
      }
    }

    let user = cachedAuthUser;
    if (!user) {
      const dbUser = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: {
          status: true,
          role: true,
          revokedBefore: true,
          account: {
            select: {
              mustChangePassword: true,
            },
          },
        },
      });
      if (!dbUser) {
        throw new UnauthorizedError("Unauthorized");
      }
      user = {
        status: dbUser.status,
        role: dbUser.role,
        revokedBeforeMs: dbUser.revokedBefore ? dbUser.revokedBefore.getTime() : null,
        mustChangePassword: Boolean(
          dbUser.account?.mustChangePassword ?? payload.mustChangePassword
        ),
      };
      await cache.set(
        cacheKeys.authUser(payload.sub),
        user,
        CACHE_TTL.AUTH_USER_SECONDS
      );
    }

    if (user.revokedBeforeMs !== null && payload.iatMs <= user.revokedBeforeMs) {
      throw new UnauthorizedError("Session invalidated after credential or status change.");
    }

    if (user.status === UserStatus.BLOCKED) {
      throw new ForbiddenError(
        "Your account has been blocked by an administrator and cannot log in.",
        "ACCOUNT_BLOCKED"
      );
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedError("Account verification required.");
    }

    if (settings && user.role !== Role.ADMIN && !request.siteSettingsChecked) {
      const siteSettings = await settings.getSettings();
      request.siteSettingsChecked = true;
      if (siteSettings.maintenanceMode) {
        throw new ServiceUnavailableError(
          "Kcalio is currently undergoing maintenance. Please try again later.",
          "MAINTENANCE_MODE"
        );
      }
    }

    const mustChangePassword = user.mustChangePassword;

    if (mustChangePassword) {
      const routeUrl = request.routeOptions?.url ?? request.url.split("?")[0] ?? "";
      const method = request.method.toUpperCase();
      const isAllowed =
        (method === "GET" && routeUrl === "/api/v1/users/profile") ||
        (method === "GET" && routeUrl === "/api/v1/users/session") ||
        (method === "POST" && routeUrl === "/api/v1/users/change-password") ||
        (method === "POST" && routeUrl === "/api/v1/auth/logout");

      if (!isAllowed) {
        throw new ForbiddenError(
          "Password change is required before accessing other resources.",
          "MUST_CHANGE_PASSWORD"
        );
      }
    }

    // Use live database role so role mutations take effect without waiting for JWT expiry
    request.authUser = {
      ...payload,
      role: user.role as Role,
      mustChangePassword,
    };
  }

  function requireRole(...allowedRoles: Role[]) {
    return async function checkRole(request: FastifyRequest, _reply: FastifyReply): Promise<void> {
      if (!request.authUser) {
        throw new UnauthorizedError("Unauthorized");
      }
      if (!allowedRoles.includes(request.authUser.role)) {
        throw new ForbiddenError("Forbidden");
      }
    };
  }

  return { authenticate, requireRole };
}
