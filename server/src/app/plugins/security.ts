import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import sensible from "@fastify/sensible";
import type { FastifyInstance, FastifyReply } from "fastify";
import { env } from "../config/env";
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from "../lib/tokens";

export function getAuthCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE_RESOLVED,
    sameSite: env.COOKIE_SAME_SITE,
    domain: env.COOKIE_DOMAIN_NORMALIZED,
    path: "/",
    maxAge: maxAgeSeconds,
  } as const;
}

export function applyDualAuthCookies(
  reply: FastifyReply,
  tokens: {
    accessToken: string;
    accessMaxAge: number;
    refreshToken?: string;
    refreshMaxAge?: number;
  }
): void {
  reply.setCookie(
    ACCESS_TOKEN_COOKIE,
    tokens.accessToken,
    getAuthCookieOptions(tokens.accessMaxAge)
  );
  if (tokens.refreshToken && tokens.refreshMaxAge) {
    reply.setCookie(
      REFRESH_TOKEN_COOKIE,
      tokens.refreshToken,
      getAuthCookieOptions(tokens.refreshMaxAge)
    );
  }
}

export function clearAllAuthCookies(reply: FastifyReply): void {
  const clearOpts = {
    path: "/",
    domain: env.COOKIE_DOMAIN_NORMALIZED,
    httpOnly: true,
    secure: env.COOKIE_SECURE_RESOLVED,
    sameSite: env.COOKIE_SAME_SITE,
  } as const;

  reply.clearCookie(ACCESS_TOKEN_COOKIE, clearOpts);
  reply.clearCookie(REFRESH_TOKEN_COOKIE, clearOpts);
}

export async function registerSecurityPlugins(app: FastifyInstance): Promise<void> {
  await app.register(sensible);

  await app.register(helmet, {
    contentSecurityPolicy:
      env.NODE_ENV === "production"
        ? {
            directives: {
              defaultSrc: ["'none'"],
              frameAncestors: ["'none'"],
              baseUri: ["'none'"],
            },
          }
        : false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
    hsts:
      env.NODE_ENV === "production" && env.COOKIE_SECURE_RESOLVED
        ? { maxAge: 31536000, includeSubDomains: true }
        : false,
  });

  await app.register(cors, {
    origin: (origin, cb) => {
      if (!origin) {
        cb(null, true);
        return;
      }
      if (env.CORS_ORIGINS.includes(origin)) {
        cb(null, true);
        return;
      }
      cb(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  });

  await app.register(cookie);
}
