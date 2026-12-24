import crypto from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { env } from "../config/env";
import type { Role } from "./nutrition";

export const ACCESS_TOKEN_COOKIE = "access_token";
export const REFRESH_TOKEN_COOKIE = "refresh_token";

export interface AccessTokenPayload {
  sub: string;
  jti: string;
  sid?: string;
  type: "access";
  iatMs: number;
  iat?: number;
  exp?: number;
  email: string;
  role: Role;
  name?: string;
  mustChangePassword?: boolean;
}

export interface RefreshTokenPayload {
  sub: string;
  tokenId: string;
  type: "refresh";
}

function getJwtSecretKey(): Uint8Array {
  return new TextEncoder().encode(env.JWT_SECRET);
}

export function parseExpiryToSeconds(value: string | undefined, fallbackSeconds: number): number {
  if (!value) return fallbackSeconds;
  const match = /^(\d+)([smhd])$/i.exec(value.trim());
  if (!match?.[1] || !match[2]) return fallbackSeconds;
  const amount = Number(match[1]);
  switch (match[2].toLowerCase()) {
    case "s":
      return amount;
    case "m":
      return amount * 60;
    case "h":
      return amount * 3600;
    case "d":
      return amount * 86400;
    default:
      return fallbackSeconds;
  }
}

export async function signAccessToken(
  payload: Omit<AccessTokenPayload, "jti" | "type" | "iatMs" | "iat" | "exp">,
  issuedAtMs = Date.now()
): Promise<{ token: string; jti: string; maxAgeSeconds: number; iatMs: number }> {
  const jti = crypto.randomUUID();
  const maxAgeSeconds = parseExpiryToSeconds(env.ACCESS_TOKEN_EXPIRES_IN, 3600);
  const token = await new SignJWT({
    type: "access",
    sid: payload.sid,
    email: payload.email,
    role: payload.role,
    name: payload.name,
    mustChangePassword: Boolean(payload.mustChangePassword),
    iatMs: issuedAtMs,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setJti(jti)
    .setIssuedAt()
    .setExpirationTime(env.ACCESS_TOKEN_EXPIRES_IN)
    .sign(getJwtSecretKey());

  return { token, jti, maxAgeSeconds, iatMs: issuedAtMs };
}

export async function verifyAccessToken(
  token: string | undefined | null
): Promise<AccessTokenPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey(), {
      algorithms: ["HS256"],
    });
    if (
      !payload.sub ||
      !payload.jti ||
      payload.type !== "access" ||
      typeof payload.email !== "string" ||
      typeof payload.role !== "string"
    ) {
      return null;
    }
    const iatMs =
      typeof payload.iatMs === "number"
        ? payload.iatMs
        : typeof payload.iat === "number"
          ? payload.iat * 1000
          : 0;
    return {
      sub: payload.sub,
      jti: payload.jti,
      sid: typeof payload.sid === "string" ? payload.sid : undefined,
      type: "access",
      iatMs,
      iat: typeof payload.iat === "number" ? payload.iat : undefined,
      exp: typeof payload.exp === "number" ? payload.exp : undefined,
      email: payload.email,
      role: payload.role as Role,
      name: typeof payload.name === "string" ? payload.name : undefined,
      mustChangePassword: Boolean(payload.mustChangePassword),
    };
  } catch {
    return null;
  }
}

export async function signRefreshToken(
  payload: Omit<RefreshTokenPayload, "type">
): Promise<{ token: string; maxAgeSeconds: number }> {
  const maxAgeSeconds = parseExpiryToSeconds(env.REFRESH_TOKEN_EXPIRES_IN, 2592000);
  const token = await new SignJWT({
    tokenId: payload.tokenId,
    type: "refresh",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(env.REFRESH_TOKEN_EXPIRES_IN)
    .sign(getJwtSecretKey());

  return { token, maxAgeSeconds };
}

export async function verifyRefreshToken(
  token: string | undefined | null
): Promise<RefreshTokenPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey(), {
      algorithms: ["HS256"],
    });
    if (!payload.sub || typeof payload.tokenId !== "string" || payload.type !== "refresh") {
      return null;
    }
    return {
      sub: payload.sub,
      tokenId: payload.tokenId,
      type: "refresh",
    };
  } catch {
    return null;
  }
}

export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function safeDigestEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function generateSecureHexToken(byteLength = 32): string {
  return crypto.randomBytes(byteLength).toString("hex");
}
