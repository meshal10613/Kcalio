import fs from "node:fs";
import path from "node:path";
import ejs from "ejs";
import { Resend } from "resend";
import { env } from "../config/env";

const PLACEHOLDER_RESEND_KEYS = new Set([
  "",
  "re_xxxxxxxxx",
  "re_live_xxxxxxxxx",
]);

function resolveTemplatesDir(): string {
  const candidates =
    env.NODE_ENV === "production"
      ? [
          path.resolve(process.cwd(), "dist/templates"),
          path.resolve(process.cwd(), "src/app/templates"),
        ]
      : [
          path.resolve(process.cwd(), "src/app/templates"),
          path.resolve(process.cwd(), "dist/templates"),
        ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(
    `EJS email templates directory not found. Checked: ${candidates.join(", ")}`
  );
}

export async function renderEmailTemplate(
  templateName:
    | "otp-verification"
    | "password-reset"
    | "password-changed"
    | "welcome"
    | "daily-digest",
  data: Record<string, unknown>
): Promise<string> {
  const templatesDir = resolveTemplatesDir();
  const templatePath = path.join(templatesDir, `${templateName}.ejs`);
  return ejs.renderFile(
    templatePath,
    {
      appName: env.APP_NAME,
      clientUrl: env.CLIENT_URL.replace(/\/+$/, ""),
      year: new Date().getUTCFullYear(),
      ...data,
    },
    {
      views: [templatesDir],
    }
  );
}

async function sendRenderedEmail({
  to,
  subject,
  html,
  text,
  devPreview,
}: {
  to: string;
  subject: string;
  html: string;
  text: string;
  devPreview?: string;
}): Promise<{ sent: boolean; devPreview?: string }> {
  const apiKey = env.RESEND_API_KEY;
  if (PLACEHOLDER_RESEND_KEYS.has(apiKey) || env.NODE_ENV === "test") {
    if (env.NODE_ENV !== "production") {
      console.info(
        `[${env.APP_NAME}] Email "${subject}" for ${to}${devPreview ? ` -> ${devPreview}` : ""}`
      );
      return { sent: true, ...(devPreview ? { devPreview } : {}) };
    }
    throw new Error("RESEND_API_KEY is not configured.");
  }

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from: env.EMAIL_FROM,
    to,
    subject,
    html,
    text,
  });

  if (error) {
    throw new Error(error.message || "Failed to send email.");
  }

  return { sent: true };
}

export async function sendPasswordResetEmail({
  to,
  name,
  resetUrl,
  otp,
  expiresMinutes = 30,
}: {
  to: string;
  name: string;
  resetUrl: string;
  otp?: string;
  expiresMinutes?: number;
}): Promise<{ sent: boolean; devPreview?: string }> {
  const html = await renderEmailTemplate("password-reset", {
    name,
    resetUrl,
    otp: otp ?? "",
    expiresMinutes,
  });

  return sendRenderedEmail({
    to,
    subject: `Reset your ${env.APP_NAME} password`,
    html,
    text: `Hi ${name || "there"}, reset your ${env.APP_NAME} password using this link (valid for ${expiresMinutes} minutes): ${resetUrl}`,
    devPreview: resetUrl,
  });
}

export async function sendOtpEmail({
  to,
  name,
  otp,
  purpose = "verify your account action",
  expiresMinutes = 15,
}: {
  to: string;
  name: string;
  otp: string;
  purpose?: string;
  expiresMinutes?: number;
}): Promise<{ sent: boolean; devPreview?: string }> {
  const html = await renderEmailTemplate("otp-verification", {
    name,
    otp,
    purpose,
    expiresMinutes,
  });

  return sendRenderedEmail({
    to,
    subject: `Your ${env.APP_NAME} verification code: ${otp}`,
    html,
    text: `Hi ${name || "there"}, your ${env.APP_NAME} OTP code is ${otp} (valid for ${expiresMinutes} minutes).`,
    devPreview: otp,
  });
}

export async function sendPasswordChangedEmail({
  to,
  name,
  changedAt = new Date().toUTCString(),
}: {
  to: string;
  name: string;
  changedAt?: string;
}): Promise<{ sent: boolean }> {
  const html = await renderEmailTemplate("password-changed", {
    name,
    changedAt,
  });

  return sendRenderedEmail({
    to,
    subject: `Your ${env.APP_NAME} password was updated`,
    html,
    text: `Hi ${name || "there"}, your ${env.APP_NAME} password was updated on ${changedAt}.`,
  });
}

export async function sendWelcomeEmail({
  to,
  name,
  dailyCalorieGoal,
}: {
  to: string;
  name: string;
  dailyCalorieGoal: number;
}): Promise<{ sent: boolean }> {
  const html = await renderEmailTemplate("welcome", {
    name,
    dailyCalorieGoal,
  });

  return sendRenderedEmail({
    to,
    subject: `Welcome to ${env.APP_NAME}`,
    html,
    text: `Hi ${name || "there"}, welcome to ${env.APP_NAME}! Your daily calorie target is ${dailyCalorieGoal} kcal.`,
  });
}

export async function sendDailyDigestEmail({
  to,
  name,
  dateLabel,
  totalKcal,
  dailyCalorieGoal,
  mealCount,
}: {
  to: string;
  name: string;
  dateLabel: string;
  totalKcal: number;
  dailyCalorieGoal: number;
  mealCount: number;
}): Promise<{ sent: boolean }> {
  const html = await renderEmailTemplate("daily-digest", {
    name,
    dateLabel,
    totalKcal,
    dailyCalorieGoal,
    mealCount,
  });

  return sendRenderedEmail({
    to,
    subject: `${env.APP_NAME} Daily Nutrition Summary — ${dateLabel}`,
    html,
    text: `Hi ${name || "there"}, on ${dateLabel} you logged ${totalKcal} kcal across ${mealCount} meal(s) (Goal: ${dailyCalorieGoal} kcal).`,
  });
}
