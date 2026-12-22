import { baseApi } from "@/store/api/baseApi";
import type { DashboardStatsResponse } from "@/types/dashboard";

export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDashboardStats: builder.query<
      DashboardStatsResponse,
      { date?: string } | void
    >({
      query: (params) => {
        const search = params?.date
          ? `?date=${encodeURIComponent(params.date)}`
          : "";
        return `/dashboard/stats${search}`;
      },
      providesTags: ["DashboardStats"],
    }),
  }),
});

export const { useGetDashboardStatsQuery } = dashboardApi;
