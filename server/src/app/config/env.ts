import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

const nodeEnv = process.env.NODE_ENV ?? "development";
const envCandidates = [
  nodeEnv === "production" ? ".env.production" : null,
  ".env",
].filter((file): file is string => Boolean(file));

for (const filename of envCandidates) {
  const fullPath = path.resolve(process.cwd(), filename);
  if (fs.existsSync(fullPath)) {
    dotenv.config({ path: fullPath, override: false });
  }
}

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  HOST: z.string().default("0.0.0.0"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  APP_NAME: z.string().trim().min(1).default("Kcalio"),
  CLIENT_URL: z.string().trim().url().default("http://localhost:3000"),
  CORS_ORIGIN: z.string().trim().default("http://localhost:3000"),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),

  DATABASE_URL: z
    .string()
    .trim()
    .default("postgresql://postgres:postgres@localhost:5432/calorie_dashboard_dev?schema=public"),
  REDIS_URL: z.string().trim().default("redis://localhost:6379"),

  JWT_SECRET: z.string().optional(),
  ACCESS_TOKEN_EXPIRES_IN: z.string().trim().default("1h"),
  REFRESH_TOKEN_EXPIRES_IN: z.string().trim().default("30d"),

  COOKIE_DOMAIN: z.string().trim().optional().default(""),
  COOKIE_SECURE: z.enum(["true", "false", ""]).optional().default(""),
  COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).default("lax"),

  RATE_LIMIT_MAX: z.coerce.number().int().min(1).default(120),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).default(60000),

  RESEND_API_KEY: z.string().optional().default(""),
  EMAIL_FROM: z.string().trim().default("Kcalio <onboarding@resend.dev>"),
  SEED_ADMIN_NAME: z.string().trim().optional().default("Kcalio Admin"),
  SEED_ADMIN_EMAIL: z.string().trim().optional().default("admin@kcalio.local"),
  SEED_ADMIN_PASSWORD: z.string().optional().default("KcalioAdmin@2026"),
  SWAGGER_ENABLED: z.enum(["true", "false", ""]).optional().default(""),
  CRON_ENABLED: z.enum(["true", "false", ""]).optional().default(""),
  CRON_DAILY_SCHEDULE: z.string().trim().default("0 0 * * *"),
  CRON_TIMEZONE: z.string().trim().default("UTC"),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid server environment configuration:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const raw = parsed.data;

const INSECURE_PRODUCTION_SECRETS = new Set([
  "replace-with-32-char-jwt-secret-dev",
  "replace-with-production-32-char-jwt-secret",
  "dev-fallback-JWT_SECRET-secret-32chars",
]);

function resolveJwtSecret(value?: string): string {
  const trimmed = value?.trim() ?? "";
  if (raw.NODE_ENV === "production") {
    if (trimmed.length < 32 || INSECURE_PRODUCTION_SECRETS.has(trimmed)) {
      throw new Error(
        "JWT_SECRET in production must be at least 32 characters and not a default placeholder."
      );
    }
    return trimmed;
  }
  if (trimmed.length > 0) {
    return trimmed;
  }
  return "dev-fallback-JWT_SECRET-secret-32chars";
}

const cookieSecureResolved =
  raw.COOKIE_SAME_SITE === "none"
    ? true
    : raw.COOKIE_SECURE === "true"
      ? true
      : raw.COOKIE_SECURE === "false"
        ? false
        : raw.NODE_ENV === "production" && !raw.CLIENT_URL.startsWith("http://");

export const env = {
  ...raw,
  JWT_SECRET: resolveJwtSecret(raw.JWT_SECRET),
  CORS_ORIGINS: raw.CORS_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter((origin) => Boolean(origin) && origin !== "*"),
  COOKIE_DOMAIN_NORMALIZED: raw.COOKIE_DOMAIN ? raw.COOKIE_DOMAIN : undefined,
  COOKIE_SECURE_RESOLVED: cookieSecureResolved,
  SWAGGER_ENABLED_RESOLVED:
    raw.SWAGGER_ENABLED === "true"
      ? true
      : raw.SWAGGER_ENABLED === "false"
        ? false
        : raw.NODE_ENV !== "production",
  CRON_ENABLED_RESOLVED:
    raw.CRON_ENABLED === "false"
      ? false
      : raw.NODE_ENV !== "test",
} as const;
