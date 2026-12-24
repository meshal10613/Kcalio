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
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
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
  SEED_ADMIN_PASSWORD: z.string().optional().default(""),
  TRUSTED_PROXIES: z
    .string()
    .trim()
    .optional()
    .default("127.0.0.1,::1,::ffff:127.0.0.1,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16"),
  STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
  UPLOAD_DIR: z.string().trim().default("uploads"),
  IMAGE_PUBLIC_BASE_URL: z.string().trim().optional().default(""),
  S3_BUCKET: z.string().trim().optional().default(""),
  S3_REGION: z.string().trim().optional().default("us-east-1"),
  S3_ENDPOINT: z.string().trim().optional().default(""),
  S3_ACCESS_KEY_ID: z.string().trim().optional().default(""),
  S3_SECRET_ACCESS_KEY: z.string().trim().optional().default(""),
  S3_PUBLIC_URL: z.string().trim().optional().default(""),
  S3_FORCE_PATH_STYLE: z.enum(["true", "false", ""]).optional().default("false"),
  VAPID_PUBLIC_KEY: z.string().trim().optional().default(""),
  VAPID_PRIVATE_KEY: z.string().trim().optional().default(""),
  VAPID_SUBJECT: z.string().trim().optional().default(""),
  SWAGGER_ENABLED: z.enum(["true", "false", ""]).optional().default(""),
  CRON_ENABLED: z.enum(["true", "false", ""]).optional().default(""),
  CRON_DAILY_SCHEDULE: z.string().trim().default("0 0 * * *"),
  CRON_TIMEZONE: z.string().trim().default("UTC"),
  GITHUB_TOKEN: z.string().trim().optional().default(""),
  WORKOUT_GITHUB_REPO: z.string().trim().default("namnq/workout-free-videos"),
  WORKOUT_GITHUB_REF: z.string().trim().default("v2.2.0"),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid server environment configuration:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const raw = parsed.data;

const INSECURE_PRODUCTION_SECRETS = new Set([
  "replace-with-32-char-jwt-secret-dev",
  "replace-with-32-char-jwt-secret-prod",
  "replace-with-production-32-char-jwt-secret",
  "dev-fallback-JWT_SECRET-secret-32chars",
]);

const PLACEHOLDER_SECRET_PATTERNS = [
  /replace[-_]?with/i,
  /changeme/i,
  /your[-_].*secret/i,
  /^dev[-_]?fallback/i,
  /^(.)\1+$/,
];

export function isInsecureJwtSecret(secret: string): boolean {
  const trimmed = secret.trim();
  if (trimmed.length < 32 || INSECURE_PRODUCTION_SECRETS.has(trimmed)) {
    return true;
  }
  return PLACEHOLDER_SECRET_PATTERNS.some((pattern) => pattern.test(trimmed));
}

export function resolveJwtSecret(value?: string, nodeEnv = raw.NODE_ENV): string {
  const trimmed = value?.trim() ?? "";
  if (nodeEnv === "production") {
    if (isInsecureJwtSecret(trimmed)) {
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

export function validateVapidConfig(
  config: {
    VAPID_PUBLIC_KEY: string;
    VAPID_PRIVATE_KEY: string;
    VAPID_SUBJECT: string;
  },
  nodeEnv = raw.NODE_ENV
) {
  const pub = config.VAPID_PUBLIC_KEY.trim();
  const priv = config.VAPID_PRIVATE_KEY.trim();
  const subj = config.VAPID_SUBJECT.trim();

  if (nodeEnv === "production") {
    if (!pub || !priv || !subj) {
      throw new Error(
        "VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, and VAPID_SUBJECT are required in production."
      );
    }
    if (!subj.startsWith("mailto:")) {
      throw new Error("VAPID_SUBJECT must start with mailto: in production.");
    }
  } else if (subj && !subj.startsWith("mailto:") && !subj.startsWith("https://")) {
    throw new Error("VAPID_SUBJECT must be a mailto: or https:// URI.");
  }

  return { publicKey: pub, privateKey: priv, subject: subj };
}

export function resolveImagePublicBaseUrl(
  rawValue: string,
  storageDriver: "local" | "s3" = raw.STORAGE_DRIVER,
  port: number = raw.PORT,
  nodeEnv: string = raw.NODE_ENV
): string {
  const trimmed = rawValue.trim();
  if (trimmed) {
    return trimmed.replace(/\/+$/, "");
  }
  if (nodeEnv === "production" && storageDriver === "local") {
    throw new Error(
      "IMAGE_PUBLIC_BASE_URL is required in production when STORAGE_DRIVER=local."
    );
  }
  return `http://127.0.0.1:${port}/uploads`;
}

export function validateCookieDomainConfig(config: {
  cookieDomain: string;
  clientUrl: string;
}): string | undefined {
  const domain = config.cookieDomain.trim();
  if (!domain) {
    return undefined;
  }
  if (domain.includes("://") || domain.includes("/") || domain.includes(":")) {
    throw new Error(
      "COOKIE_DOMAIN must be a bare domain (e.g. .example.com) without scheme, port, or path."
    );
  }

  const normalizedDomain = domain.replace(/^\.+/, "").toLowerCase();
  const clientHost = new URL(config.clientUrl).hostname.toLowerCase();
  const isLoopback = clientHost === "localhost" || clientHost === "127.0.0.1";
  if (
    !isLoopback &&
    clientHost !== normalizedDomain &&
    !clientHost.endsWith(`.${normalizedDomain}`)
  ) {
    throw new Error(
      `COOKIE_DOMAIN (${domain}) does not cover CLIENT_URL host (${clientHost}); Next.js proxy will not receive auth cookies.`
    );
  }

  return domain;
}

const vapidResolved = validateVapidConfig(raw);
const cookieDomainNormalized = validateCookieDomainConfig({
  cookieDomain: raw.COOKIE_DOMAIN,
  clientUrl: raw.CLIENT_URL,
});
const imagePublicBaseUrlResolved = resolveImagePublicBaseUrl(
  raw.IMAGE_PUBLIC_BASE_URL
);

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
  TRUSTED_PROXIES_LIST: raw.TRUSTED_PROXIES.split(",")
    .map((ip) => ip.trim())
    .filter(Boolean),
  COOKIE_DOMAIN_NORMALIZED: cookieDomainNormalized,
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
  IMAGE_PUBLIC_BASE_URL_RESOLVED: imagePublicBaseUrlResolved,
  VAPID_PUBLIC_KEY: vapidResolved.publicKey,
  VAPID_PRIVATE_KEY: vapidResolved.privateKey,
  VAPID_SUBJECT: vapidResolved.subject,
} as const;
