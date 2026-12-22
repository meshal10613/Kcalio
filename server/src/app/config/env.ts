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
  SEED_USER_PASSWORD: z.string().optional().default("Kcalio@2026"),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid server environment configuration:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const raw = parsed.data;

function resolveJwtSecret(value?: string): string {
  const trimmed = value?.trim() ?? "";
  if (trimmed.length > 0) {
    return trimmed;
  }
  if (raw.NODE_ENV === "production") {
    throw new Error("Missing required production environment variable: JWT_SECRET");
  }
  return "dev-fallback-JWT_SECRET-secret-32chars";
}

export const env = {
  ...raw,
  JWT_SECRET: resolveJwtSecret(raw.JWT_SECRET),
  CORS_ORIGINS: raw.CORS_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  COOKIE_DOMAIN_NORMALIZED: raw.COOKIE_DOMAIN ? raw.COOKIE_DOMAIN : undefined,
  COOKIE_SECURE_RESOLVED:
    raw.COOKIE_SECURE === "true"
      ? true
      : raw.COOKIE_SECURE === "false"
        ? false
        : raw.NODE_ENV === "production" && !raw.CLIENT_URL.startsWith("http://"),
} as const;
