import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { getInternalApiBaseUrl } from "@/lib/env";
import type { UserProfile } from "@/types/user";

export const ACCESS_TOKEN_COOKIE = "access_token";
export const REFRESH_TOKEN_COOKIE = "refresh_token";
export const REFRESHED_TOKEN_HEADER = "x-refreshed-access-token";
export const AUTH_TRANSIENT_ERROR_HEADER = "x-auth-transient-error";

export type ServerAuthState =
  | { status: "authenticated"; user: UserProfile }
  | { status: "unauthenticated"; user: null }
  | { status: "transient_error"; user: null; httpStatus: number };

export const getServerAuthState = cache(async (): Promise<ServerAuthState> => {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);

  const transientHeader = headerStore.get(AUTH_TRANSIENT_ERROR_HEADER);
  if (transientHeader) {
    const parsedStatus = Number(transientHeader);
    return {
      status: "transient_error",
      user: null,
      httpStatus: Number.isFinite(parsedStatus) && parsedStatus > 0 ? parsedStatus : 503,
    };
  }

  const refreshedAccessToken = headerStore.get(REFRESHED_TOKEN_HEADER);
  const accessToken = refreshedAccessToken ?? cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = cookieStore.get(REFRESH_TOKEN_COOKIE)?.value;

  if (!accessToken && !refreshToken) {
    return { status: "unauthenticated", user: null };
  }

  const reqHeaders = new Headers();
  if (process.env.TRUST_PROXY === "true") {
    const xff = headerStore.get("x-forwarded-for");
    const xRealIp = headerStore.get("x-real-ip");
    if (xff) reqHeaders.set("x-forwarded-for", xff);
    if (xRealIp) reqHeaders.set("x-real-ip", xRealIp);
  }

  if (refreshedAccessToken) {
    reqHeaders.set("authorization", `Bearer ${refreshedAccessToken}`);
  } else {
    const cookiePairs: string[] = [];
    if (accessToken) cookiePairs.push(`${ACCESS_TOKEN_COOKIE}=${encodeURIComponent(accessToken)}`);
    if (refreshToken) cookiePairs.push(`${REFRESH_TOKEN_COOKIE}=${encodeURIComponent(refreshToken)}`);
    if (cookiePairs.length > 0) {
      reqHeaders.set("cookie", cookiePairs.join("; "));
    }
  }

  try {
    const res = await fetch(`${getInternalApiBaseUrl()}/api/v1/users/session`, {
      method: "GET",
      headers: reqHeaders,
      cache: "no-store",
    });

    if (res.status === 401 || res.status === 403) {
      return { status: "unauthenticated", user: null };
    }

    if (!res.ok) {
      return { status: "transient_error", user: null, httpStatus: res.status };
    }

    const data = (await res.json()) as { user?: UserProfile };
    if (!data.user) {
      return { status: "unauthenticated", user: null };
    }

    return { status: "authenticated", user: data.user };
  } catch {
    return { status: "transient_error", user: null, httpStatus: 503 };
  }
});

export async function getServerAuthUser(): Promise<UserProfile | null> {
  const state = await getServerAuthState();
  return state.status === "authenticated" ? state.user : null;
}

export async function getServerApiJson<T>(path: string): Promise<T | null> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const refreshedAccessToken = headerStore.get(REFRESHED_TOKEN_HEADER);
  const accessToken =
    refreshedAccessToken ?? cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = cookieStore.get(REFRESH_TOKEN_COOKIE)?.value;

  if (!accessToken && !refreshToken) {
    return null;
  }

  const reqHeaders = new Headers();
  if (refreshedAccessToken) {
    reqHeaders.set("authorization", `Bearer ${refreshedAccessToken}`);
  } else {
    const cookiePairs: string[] = [];
    if (accessToken) {
      cookiePairs.push(`${ACCESS_TOKEN_COOKIE}=${encodeURIComponent(accessToken)}`);
    }
    if (refreshToken) {
      cookiePairs.push(`${REFRESH_TOKEN_COOKIE}=${encodeURIComponent(refreshToken)}`);
    }
    if (cookiePairs.length > 0) {
      reqHeaders.set("cookie", cookiePairs.join("; "));
    }
  }

  try {
    const res = await fetch(`${getInternalApiBaseUrl()}${path}`, {
      method: "GET",
      headers: reqHeaders,
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
