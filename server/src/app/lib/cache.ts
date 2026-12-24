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
  sessionUser: (userId: string) => `kcalio:user:session:${userId}`,
  publicProfile: (username: string) =>
    `kcalio:user:public:${username.trim().toLowerCase()}`,
  authUser: (userId: string) => `kcalio:auth:user:${userId}`,
  foodsCatalogVersion: () => `kcalio:v:foods`,
  foodsCatalog: (queryKey: string, version = "0") =>
    `kcalio:foods:catalog:v${version}:${queryKey}`,
  dashboardStatsVersion: (userId: string) => `kcalio:v:dash:${userId}`,
  dashboardStats: (userId: string, dateKey: string, version = "0") =>
    `kcalio:dashboard:stats:${userId}:v${version}:${dateKey}`,
  bodyMetricsVersion: (userId: string) => `kcalio:v:metrics:${userId}`,
  bodyMetrics: (userId: string, range: string, version = "0") =>
    `kcalio:metrics:${userId}:v${version}:${range}`,
  workoutsLibrary: (userId: string) => `kcalio:workouts:lib:${userId}`,
  categoriesPublic: () => `kcalio:categories:public`,
  exercisesCatalogVersion: () => `kcalio:v:exercises`,
  exercisesCatalog: (queryKey: string, version = "0") =>
    `kcalio:exercises:catalog:v${version}:${queryKey}`,
  adminMonitorStats: () => `kcalio:admin:monitor:stats`,
  adminBadgesStats: () => `kcalio:admin:badges:stats`,
  revokedAccessJti: (jti: string) => `kcalio:auth:revoked-jti:${jti}`,
  revokedSession: (sessionId: string) => `kcalio:auth:revoked-session:${sessionId}`,
  revokedBefore: (userId: string) => `kcalio:auth:revoked-before:${userId}`,
  otpAttempts: (userId: string) => `kcalio:auth:otp-attempts:${userId}`,
  otpCooldown: (userId: string) => `kcalio:auth:otp-cooldown:${userId}`,
  otpSendCount: (userId: string) => `kcalio:auth:otp-sends:${userId}`,
  refreshGrace: (sessionId: string) => `kcalio:auth:refresh-grace:${sessionId}`,
  siteSettings: () => `kcalio:site:settings`,
} as const;

export const CACHE_TTL = {
  USER_PROFILE_SECONDS: 300,
  PUBLIC_PROFILE_SECONDS: 60,
  AUTH_USER_SECONDS: 30,
  FOODS_LIST_SECONDS: 600,
  DASHBOARD_STATS_SECONDS: 300,
  OTP_ATTEMPTS_SECONDS: 900,
  OTP_COOLDOWN_SECONDS: 60,
  OTP_SEND_WINDOW_SECONDS: 900,
  REFRESH_GRACE_SECONDS: 10,
  SITE_SETTINGS_SECONDS: 60,
  ADMIN_MONITOR_SECONDS: 60,
  ADMIN_BADGES_SECONDS: 120,
  EXERCISES_CATALOG_SECONDS: 300,
  VERSION_SECONDS: 86400,
} as const;

export async function getCacheVersion(
  cache: CacheService,
  versionKey: string
): Promise<string> {
  return (await cache.getString(versionKey)) ?? "0";
}

export async function bumpCacheVersion(
  cache: CacheService,
  versionKey: string
): Promise<void> {
  await cache.setString(
    versionKey,
    `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    CACHE_TTL.VERSION_SECONDS
  );
}
