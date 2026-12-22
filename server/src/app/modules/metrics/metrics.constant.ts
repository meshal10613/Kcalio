export const METRIC_HISTORY_RANGES = ["7d", "30d", "90d", "all"] as const;

export const METRIC_CACHE_TTL_SECONDS = 300;

export const METRIC_LIMITS = {
  HEIGHT_MIN: 50,
  HEIGHT_MAX: 260,
  WEIGHT_MIN: 20,
  WEIGHT_MAX: 400,
  NOTES_MAX: 300,
} as const;

export const METRIC_MESSAGES = {
  NOT_FOUND: "Body metric log not found.",
  FUTURE_DATE: "Body metric date cannot be in the future.",
} as const;
