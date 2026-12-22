import type { MetricRange } from "@/types/enum";

export interface BodyMetricLog {
  id: string;
  userId: string;
  date: string;
  weight: number;
  height: number;
  bmi: number;
  bmr: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BodyMetricsSummary {
  latestWeight: number | null;
  latestHeight: number | null;
  weightChange: number | null;
  heightChange: number | null;
  latestBmi: number | null;
  latestBmr: number | null;
  minWeight: number | null;
  maxWeight: number | null;
  totalEntries: number;
}

export interface BodyMetricsHistoryResponse {
  range: MetricRange;
  entries: BodyMetricLog[];
  summary: BodyMetricsSummary;
}

export interface UpsertBodyMetricRequest {
  date: string;
  weight: number;
  height: number;
  notes?: string;
}
