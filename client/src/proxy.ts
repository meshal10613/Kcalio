import { NextResponse, type NextRequest } from "next/server";
import { getInternalApiBaseUrl } from "./lib/env";
import type { UserProfile } from "./types/user";
import { Role } from "./types/enum";

export const ACCESS_TOKEN_COOKIE = "access_token";
export const REFRESH_TOKEN_COOKIE = "refresh_token";
export const REFRESHED_TOKEN_HEADER = "x-refreshed-access-token";
export const AUTH_TRANSIENT_ERROR_HEADER = "x-auth-transient-error";

const PUBLIC_AUTH_PAGES = new Set([
  "/login",
  "/register",
  "/verify-otp",
  "/forgot-password",
  "/reset-password",
]);

type AuthFetchResult<T> =
  | { status: "ok"; data: T }
  | { status: "invalid" }
  | { status: "transient_error"; httpStatus: number };

interface LocalTokenClaims {
  sub: string;
  role: string;
  mustChangePassword: boolean;
}

function base64UrlToUint8Array(input: string): Uint8Array<ArrayBuffer> {
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const buf = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

let warnedMissingJwtSecret = false;

/**
 * Local JWT check in proxy.ts to avoid a redundant /api/users/profile round-trip
 * on every navigation. The Fastify API remains the authority on token revocation
 * and user status when the Server Layout performs its single deduplicated fetch.
 *
 * NOTE: `JWT_SECRET` must match `server/.env` so proxy.ts can verify access
 * tokens locally without falling back to `POST /api/v1/auth/refresh` on every
 * navigation.
 */
async function verifyAccessTokenLocally(
  token: string
): Promise<LocalTokenClaims | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
      return null;
    }

    const secret = process.env.JWT_SECRET?.trim();
    const allowUnverifiedDev =
      process.env.NODE_ENV !== "production" &&
      process.env.ALLOW_UNVERIFIED_DEV_JWT === "true";

    if (!secret) {
      if (!warnedMissingJwtSecret) {
        warnedMissingJwtSecret = true;
        console.warn(
          "[Kcalio proxy] JWT_SECRET is not set in client environment; local token verification is disabled."
        );
      }
      if (!allowUnverifiedDev) {
        return null;
      }
    } else if (typeof crypto !== "undefined" && crypto.subtle) {
      const key = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(secret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["verify"]
      );
      const signingInput = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
      const sig = base64UrlToUint8Array(parts[2]);
      const valid = await crypto.subtle.verify("HMAC", key, sig, signingInput);
      if (!valid) return null;
    } else {
      return null;
    }

    const payloadJson = new TextDecoder().decode(base64UrlToUint8Array(parts[1]));
    const payload = JSON.parse(payloadJson) as {
      sub?: unknown;
      type?: unknown;
      role?: unknown;
      exp?: unknown;
      mustChangePassword?: unknown;
    };

    if (
      typeof payload.sub !== "string" ||
      payload.type !== "access" ||
      typeof payload.role !== "string" ||
      typeof payload.exp !== "number"
    ) {
      return null;
    }

    if (payload.exp * 1000 <= Date.now()) {
      return null;
    }

    return {
      sub: payload.sub,
      role: payload.role,
      mustChangePassword: Boolean(payload.mustChangePassword),
    };
  } catch {
    return null;
  }
}

function isProtectedPagePath(pathname: string): boolean {
  return (
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/change-password") ||
    pathname.startsWith("/profile") ||
    pathname.startsWith("/admin")
  );
}

function extractSetCookies(headers: Headers): string[] {
  if (typeof headers.getSetCookie === "function") {
    return headers.getSetCookie();
  }
  const single = headers.get("set-cookie");
  return single ? [single] : [];
}

function extractAccessTokenFromSetCookies(setCookies: string[]): string | null {
  for (const header of setCookies) {
    const prefix = `${ACCESS_TOKEN_COOKIE}=`;
    if (header.startsWith(prefix)) {
      const value = header.slice(prefix.length).split(";")[0];
      if (value) {
        return decodeURIComponent(value);
      }
    }
  }
  return null;
}

function applySetCookies(response: NextResponse, setCookies: string[]): void {
  for (const cookieHeader of setCookies) {
    response.headers.append("set-cookie", cookieHeader);
  }
}

function clearAuthCookies(response: NextResponse): void {
  response.cookies.delete(ACCESS_TOKEN_COOKIE);
  response.cookies.delete(REFRESH_TOKEN_COOKIE);
}

function getClientIpHeaders(request: NextRequest): Record<string, string> {
  const forwarded: Record<string, string> = {};
  const trustProxy = process.env.TRUST_PROXY === "true";

  if (trustProxy) {
    const xff = request.headers.get("x-forwarded-for");
    const xRealIp = request.headers.get("x-real-ip");
    if (xff) forwarded["x-forwarded-for"] = xff;
    if (xRealIp) forwarded["x-real-ip"] = xRealIp;
    return forwarded;
  }

  const directIp = (request as NextRequest & { ip?: string }).ip;
  if (directIp) {
    forwarded["x-forwarded-for"] = directIp;
    forwarded["x-real-ip"] = directIp;
  }

  return forwarded;
}

async function refreshWithCookie(
  cookieHeader: string,
  userAgent: string | null,
  ipHeaders: Record<string, string>
): Promise<AuthFetchResult<{ user: UserProfile; setCookies: string[] }>> {
  try {
    const headers: Record<string, string> = { ...ipHeaders, cookie: cookieHeader };
    if (userAgent) headers["user-agent"] = userAgent;

    const res = await fetch(`${getInternalApiBaseUrl()}/api/v1/auth/refresh`, {
      method: "POST",
      headers,
      cache: "no-store",
    });

    if (res.status === 401 || res.status === 403) {
      return { status: "invalid" };
    }
    if (!res.ok) {
      return { status: "transient_error", httpStatus: res.status };
    }

    const setCookies = extractSetCookies(res.headers);
    const data = (await res.json()) as { user?: UserProfile };
    if (!data.user) {
      return { status: "invalid" };
    }
    return { status: "ok", data: { user: data.user, setCookies } };
  } catch {
    return { status: "transient_error", httpStatus: 503 };
  }
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith("/_next") || pathname === "/favicon.ico") {
    return NextResponse.next();
  }

  // Strip client-supplied internal trust headers on every incoming request
  const sanitizedHeaders = new Headers(request.headers);
  sanitizedHeaders.delete(REFRESHED_TOKEN_HEADER);
  sanitizedHeaders.delete(AUTH_TRANSIENT_ERROR_HEADER);
  sanitizedHeaders.delete("x-user-id");
  sanitizedHeaders.delete("x-user-email");
  sanitizedHeaders.delete("x-user-role");

  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  const cookieHeader = request.headers.get("cookie") || "";
  const ipHeaders = getClientIpHeaders(request);

  let claims: LocalTokenClaims | null = accessToken
    ? await verifyAccessTokenLocally(accessToken)
    : null;
  let refreshedSetCookies: string[] = [];
  let transientErrorStatus: number | null = null;

  if (!claims && refreshToken) {
    const refreshed = await refreshWithCookie(
      cookieHeader,
      request.headers.get("user-agent"),
      ipHeaders
    );
    if (refreshed.status === "ok") {
      claims = {
        sub: refreshed.data.user.id,
        role: refreshed.data.user.role,
        mustChangePassword: Boolean(refreshed.data.user.mustChangePassword),
      };
      refreshedSetCookies = refreshed.data.setCookies;
    } else if (refreshed.status === "transient_error") {
      transientErrorStatus = refreshed.httpStatus;
    }
  }

  if (transientErrorStatus !== null) {
    sanitizedHeaders.set(AUTH_TRANSIENT_ERROR_HEADER, String(transientErrorStatus));
    return NextResponse.next({
      request: { headers: sanitizedHeaders },
    });
  }

  if (PUBLIC_AUTH_PAGES.has(pathname)) {
    if (claims) {
      const target = claims.mustChangePassword
        ? "/change-password"
        : claims.role === Role.ADMIN
          ? "/admin"
          : "/dashboard";
      const response = NextResponse.redirect(new URL(target, request.url));
      applySetCookies(response, refreshedSetCookies);
      return response;
    }

    const response = NextResponse.next({
      request: { headers: sanitizedHeaders },
    });
    if ((accessToken || refreshToken) && !claims) {
      clearAuthCookies(response);
    }
    return response;
  }

  if (isProtectedPagePath(pathname)) {
    if (!claims) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
      const response = NextResponse.redirect(loginUrl);
      if (accessToken || refreshToken) {
        clearAuthCookies(response);
      }
      return response;
    }

    if (
      (pathname.startsWith("/admin-dashboard") ||
        pathname.startsWith("/dashboard/admin") ||
        pathname.startsWith("/admin")) &&
      claims.role !== Role.ADMIN
    ) {
      const response = NextResponse.redirect(new URL("/dashboard", request.url));
      applySetCookies(response, refreshedSetCookies);
      return response;
    }

    if (
      (pathname.startsWith("/dashboard") ||
        pathname.startsWith("/onboarding")) &&
      claims.role === Role.ADMIN
    ) {
      const response = NextResponse.redirect(new URL("/admin", request.url));
      applySetCookies(response, refreshedSetCookies);
      return response;
    }

    if (
      claims.mustChangePassword &&
      (pathname.startsWith("/dashboard") ||
        pathname.startsWith("/admin") ||
        pathname.startsWith("/profile"))
    ) {
      const response = NextResponse.redirect(new URL("/change-password", request.url));
      applySetCookies(response, refreshedSetCookies);
      return response;
    }

    const newAccessToken = extractAccessTokenFromSetCookies(refreshedSetCookies);
    if (newAccessToken) {
      sanitizedHeaders.set(REFRESHED_TOKEN_HEADER, newAccessToken);
    }

    const response = NextResponse.next({
      request: { headers: sanitizedHeaders },
    });
    applySetCookies(response, refreshedSetCookies);
    return response;
  }

  const newAccessToken = extractAccessTokenFromSetCookies(refreshedSetCookies);
  if (newAccessToken) {
    sanitizedHeaders.set(REFRESHED_TOKEN_HEADER, newAccessToken);
  }
  const response = NextResponse.next({
    request: { headers: sanitizedHeaders },
  });
  applySetCookies(response, refreshedSetCookies);
  return response;
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/register",
    "/verify-otp",
    "/forgot-password",
    "/reset-password",
    "/change-password",
    "/onboarding",
    "/dashboard/:path*",
    "/admin/:path*",
    "/profile/:path*",
    "/admin-dashboard/:path*",
  ],
};
