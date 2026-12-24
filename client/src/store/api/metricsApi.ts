import { baseApi } from "@/store/api/baseApi";
import { MetricRange } from "@/types/enum";
import type {
  BodyMetricLog,
  BodyMetricsHistoryResponse,
  UpsertBodyMetricRequest,
} from "@/types/metrics";

export const metricsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getBodyMetrics: builder.query<
      BodyMetricsHistoryResponse,
      { range?: MetricRange } | void
    >({
      query: (params) => {
        const range = params?.range ?? MetricRange.D30;
        return `/metrics?range=${encodeURIComponent(range)}`;
      },
      providesTags: ["BodyMetrics"],
    }),
    upsertBodyMetric: builder.mutation<
      { metric: BodyMetricLog },
      UpsertBodyMetricRequest
    >({
      query: (body) => ({
        url: "/metrics",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["BodyMetrics", "UserProfile", "DashboardStats"],
    }),
    deleteBodyMetric: builder.mutation<{ deleted: boolean; id: string }, string>({
      query: (id) => ({
        url: `/metrics/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["BodyMetrics", "UserProfile", "DashboardStats"],
    }),
  }),
});

export const {
  useGetBodyMetricsQuery,
  useUpsertBodyMetricMutation,
  useDeleteBodyMetricMutation,
} = metricsApi;
