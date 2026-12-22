import type { FastifyReply, FastifyRequest } from "fastify";
import { cacheKeys, type CacheService } from "../lib/cache";
import { ForbiddenError, UnauthorizedError } from "../lib/errors";
import type { Role } from "../lib/nutrition";
import {
  ACCESS_TOKEN_COOKIE,
  verifyAccessToken,
  type AccessTokenPayload,
} from "../lib/tokens";

declare module "fastify" {
  interface FastifyRequest {
    authUser?: AccessTokenPayload;
  }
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

export function createAuthGuards(cache: CacheService) {
  async function authenticate(request: FastifyRequest, _reply: FastifyReply): Promise<void> {
    const rawToken = extractAccessToken(request);
    if (!rawToken) {
      throw new UnauthorizedError("Unauthorized");
    }

    const payload = await verifyAccessToken(rawToken);
    if (!payload) {
      throw new UnauthorizedError("Unauthorized");
    }

    const [revokedJti, revokedBeforeRaw] = await Promise.all([
      cache.getString(cacheKeys.revokedAccessJti(payload.jti)),
      cache.getString(cacheKeys.revokedBefore(payload.sub)),
    ]);

    if (revokedJti) {
      throw new UnauthorizedError("Session token has been revoked.");
    }

    if (revokedBeforeRaw) {
      const revokedBeforeMs = Number(revokedBeforeRaw);
      if (Number.isFinite(revokedBeforeMs) && payload.iatMs <= revokedBeforeMs) {
        throw new UnauthorizedError("Session invalidated after password change.");
      }
    }

    request.authUser = payload;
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
