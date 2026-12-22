import { NextResponse, type NextRequest } from "next/server";
import { getInternalApiBaseUrl } from "@/lib/env";
import type { UserProfile } from "@/types/user";

const ACCESS_TOKEN_COOKIE = "access_token";
const REFRESH_TOKEN_COOKIE = "refresh_token";
const REFRESHED_TOKEN_HEADER = "x-refreshed-access-token";

const PUBLIC_AUTH_PAGES = new Set([
  "/login",
  "/register",
  "/verify-otp",
  "/forgot-password",
  "/reset-password",
]);

function isProtectedPagePath(pathname: string): boolean {
  return (
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/change-password") ||
    pathname.startsWith("/admin-dashboard")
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

async function fetchProfileWithCookie(cookieHeader: string): Promise<UserProfile | null> {
  try {
    const res = await fetch(`${getInternalApiBaseUrl()}/api/users/profile`, {
      method: "GET",
      headers: { cookie: cookieHeader },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { user?: UserProfile };
    return data.user ?? null;
  } catch {
    return null;
  }
}

async function refreshWithCookie(
  cookieHeader: string,
  userAgent: string | null
): Promise<{ user: UserProfile; setCookies: string[] } | null> {
  try {
    const headers: Record<string, string> = { cookie: cookieHeader };
    if (userAgent) headers["user-agent"] = userAgent;

    const res = await fetch(`${getInternalApiBaseUrl()}/api/auth/refresh`, {
      method: "POST",
      headers,
      cache: "no-store",
    });

    if (!res.ok) return null;
    const setCookies = extractSetCookies(res.headers);
    const data = (await res.json()) as { user?: UserProfile };
    if (!data.user) return null;
    return { user: data.user, setCookies };
  } catch {
    return null;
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
  sanitizedHeaders.delete("x-user-id");
  sanitizedHeaders.delete("x-user-email");
  sanitizedHeaders.delete("x-user-role");

  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  const cookieHeader = request.headers.get("cookie") || "";

  let user: UserProfile | null = null;
  let refreshedSetCookies: string[] = [];

  if (accessToken) {
    user = await fetchProfileWithCookie(cookieHeader);
  }

  if (!user && refreshToken) {
    const refreshed = await refreshWithCookie(
      cookieHeader,
      request.headers.get("user-agent")
    );
    if (refreshed) {
      user = refreshed.user;
      refreshedSetCookies = refreshed.setCookies;
    }
  }

  if (PUBLIC_AUTH_PAGES.has(pathname)) {
    if (user) {
      const target = user.mustChangePassword ? "/change-password" : "/dashboard";
      const response = NextResponse.redirect(new URL(target, request.url));
      applySetCookies(response, refreshedSetCookies);
      return response;
    }

    const response = NextResponse.next({
      request: { headers: sanitizedHeaders },
    });
    if ((accessToken || refreshToken) && !user) {
      clearAuthCookies(response);
    }
    return response;
  }

  if (isProtectedPagePath(pathname)) {
    if (!user) {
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
        pathname.startsWith("/dashboard/admin")) &&
      user.role !== "ADMIN"
    ) {
      const response = NextResponse.redirect(new URL("/dashboard", request.url));
      applySetCookies(response, refreshedSetCookies);
      return response;
    }

    if (user.mustChangePassword && pathname.startsWith("/dashboard")) {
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
    "/admin-dashboard/:path*",
  ],
};
