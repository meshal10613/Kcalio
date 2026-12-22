export interface CacheService {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
  getString(key: string): Promise<string | null>;
  setString(key: string, value: string, ttlSeconds: number): Promise<void>;
  del(...keys: string[]): Promise<void>;
  delByPrefix(prefix: string): Promise<void>;
  ping(): Promise<{ ok: boolean; latencyMs: number }>;
  disconnect(): Promise<void>;
}

export const cacheKeys = {
  userProfile: (userId: string) => `kcalio:user:profile:${userId}`,
  foodsList: (userId: string) => `kcalio:foods:list:${userId}`,
  dashboardStatsPrefix: (userId: string) => `kcalio:dashboard:stats:${userId}:`,
  dashboardStats: (userId: string, dateKey: string) =>
    `kcalio:dashboard:stats:${userId}:${dateKey}`,
  bodyMetricsPrefix: (userId: string) => `kcalio:metrics:${userId}:`,
  bodyMetrics: (userId: string, range: string) =>
    `kcalio:metrics:${userId}:${range}`,
  workoutsLibrary: (userId: string) => `kcalio:workouts:lib:${userId}`,
  revokedAccessJti: (jti: string) => `kcalio:auth:revoked-jti:${jti}`,
  revokedBefore: (userId: string) => `kcalio:auth:revoked-before:${userId}`,
  otpAttempts: (userId: string) => `kcalio:auth:otp-attempts:${userId}`,
} as const;

export const CACHE_TTL = {
  USER_PROFILE_SECONDS: 300,
  FOODS_LIST_SECONDS: 600,
  DASHBOARD_STATS_SECONDS: 300,
  OTP_ATTEMPTS_SECONDS: 900,
} as const;
