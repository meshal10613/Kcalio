import type { z } from "zod";
import type {
  bodyMetricLogDtoSchema,
  bodyMetricsHistoryResponseSchema,
  metricIdParamsSchema,
  metricsHistoryQuerySchema,
  upsertBodyMetricBodySchema,
} from "./metrics.validation";

export type MetricsHistoryQuery = z.infer<typeof metricsHistoryQuerySchema>;
export type UpsertBodyMetricBody = z.infer<typeof upsertBodyMetricBodySchema>;
export type MetricIdParams = z.infer<typeof metricIdParamsSchema>;
export type BodyMetricLogDTO = z.infer<typeof bodyMetricLogDtoSchema>;
export type BodyMetricsHistoryResponse = z.infer<
  typeof bodyMetricsHistoryResponseSchema
>;

export interface DeleteMetricResult {
  deleted: true;
  id: string;
}
