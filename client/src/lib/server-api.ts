import "server-only";
import { cookies, headers } from "next/headers";
import { getInternalApiBaseUrl } from "@/lib/env";
import type { UserProfile } from "@/types/user";

export const ACCESS_TOKEN_COOKIE = "access_token";
export const REFRESH_TOKEN_COOKIE = "refresh_token";
export const REFRESHED_TOKEN_HEADER = "x-refreshed-access-token";

export async function getServerAuthUser(): Promise<UserProfile | null> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);

  const refreshedAccessToken = headerStore.get(REFRESHED_TOKEN_HEADER);
  const accessToken = refreshedAccessToken ?? cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = cookieStore.get(REFRESH_TOKEN_COOKIE)?.value;

  if (!accessToken && !refreshToken) {
    return null;
  }

  const reqHeaders = new Headers();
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
    const res = await fetch(`${getInternalApiBaseUrl()}/api/users/profile`, {
      method: "GET",
      headers: reqHeaders,
      cache: "no-store",
    });

    if (!res.ok) {
      return null;
    }

    const data = (await res.json()) as { user?: UserProfile };
    return data.user ?? null;
  } catch {
    return null;
  }
}
