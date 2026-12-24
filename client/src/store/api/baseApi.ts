import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { getClientApiBaseUrl } from "@/lib/env";
import { clearUser } from "@/store/userSlice";

const dynamicBaseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const rawBaseQuery = fetchBaseQuery({
    baseUrl: getClientApiBaseUrl(),
    credentials: "include",
  });
  return rawBaseQuery(args, api, extraOptions);
};

let refreshPromise: Promise<"ok" | "invalid" | "transient_error"> | null = null;

async function attemptTokenRefresh(
  api: Parameters<BaseQueryFn>[1],
  extraOptions: Parameters<BaseQueryFn>[2]
): Promise<"ok" | "invalid" | "transient_error"> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const refreshResult = await dynamicBaseQuery(
          { url: "/auth/refresh", method: "POST" },
          api,
          extraOptions
        );
        if (!refreshResult.error) {
          return "ok";
        }
        const status = refreshResult.error.status;
        if (status === 401 || status === 403) {
          return "invalid";
        }
        return "transient_error";
      } catch {
        return "transient_error";
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await dynamicBaseQuery(args, api, extraOptions);

  const requestUrl = typeof args === "string" ? args : args.url;
  const isAuthBypass =
    requestUrl.includes("/auth/refresh") ||
    requestUrl.includes("/auth/login") ||
    requestUrl.includes("/auth/register") ||
    requestUrl.includes("/auth/verify-otp") ||
    requestUrl.includes("/auth/send-otp") ||
    requestUrl.includes("/auth/forgot-password") ||
    requestUrl.includes("/auth/reset-password");

  if (result.error && result.error.status === 401 && !isAuthBypass) {
    const refreshed = await attemptTokenRefresh(api, extraOptions);
    if (refreshed === "ok") {
      result = await dynamicBaseQuery(args, api, extraOptions);
    } else if (refreshed === "invalid") {
      api.dispatch(clearUser());
      api.dispatch(baseApi.util.resetApiState());
      const path = typeof window !== "undefined" ? window.location.pathname : "";
      if (
        typeof window !== "undefined" &&
        !path.startsWith("/login") &&
        !path.startsWith("/register") &&
        !path.startsWith("/verify-otp")
      ) {
        window.location.replace("/login");
      }
    }
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    "DashboardStats",
    "Meals",
    "Foods",
    "FoodRequests",
    "AdminFoods",
    "AdminFoodRequests",
    "Notifications",
    "UserProfile",
    "AdminUsers",
    "AdminMonitor",
    "BodyMetrics",
    "WorkoutExercises",
    "WorkoutLogs",
    "WeeklySchedule",
    "SiteSettings",
  ],
  endpoints: () => ({}),
});
