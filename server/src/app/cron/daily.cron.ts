import cron, { type ScheduledTask } from "node-cron";
import type { PrismaClient } from "../../generated/prisma/client";

export const DAILY_CRON_DEFAULT_SCHEDULE = "0 0 * * *";
const REVOKED_SESSION_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
const READ_NOTIFICATION_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
const UNREAD_NOTIFICATION_RETENTION_MS = 90 * 24 * 60 * 60 * 1000;

export interface CronLogger {
  info: (obj: unknown, msg?: string) => void;
  error: (obj: unknown, msg?: string) => void;
}

export interface DailyMaintenanceResult {
  purgedSessions: number;
  clearedExpiredOtps: number;
  clearedExpiredResetTokens: number;
  prunedNotifications: number;
  ranAt: string;
  durationMs: number;
}

/**
 * Performs daily database hygiene: purges expired/stale sessions and clears
 * expired OTP and password-reset secrets on Account records.
 */
export async function runDailyMaintenanceJob(
  prisma: PrismaClient,
  logger?: CronLogger
): Promise<DailyMaintenanceResult> {
  const startedAt = Date.now();
  const now = new Date();
  const staleRevokedBefore = new Date(now.getTime() - REVOKED_SESSION_RETENTION_MS);
  const readNotifBefore = new Date(now.getTime() - READ_NOTIFICATION_RETENTION_MS);
  const unreadNotifBefore = new Date(now.getTime() - UNREAD_NOTIFICATION_RETENTION_MS);

  const [sessionsRes, otpsRes, resetTokensRes, notifRes] = await Promise.all([
    prisma.session.deleteMany({
      where: {
        OR: [
          { expiresAt: { lt: now } },
          { revokedAt: { lt: staleRevokedBefore } },
        ],
      },
    }),
    prisma.account.updateMany({
      where: {
        otpExpiresIn: { lt: now },
        otp: { not: null },
      },
      data: {
        otp: null,
        otpExpiresIn: null,
      },
    }),
    prisma.account.updateMany({
      where: {
        resetTokenExpiry: { lt: now },
        resetToken: { not: null },
      },
      data: {
        resetToken: null,
        resetTokenExpiry: null,
      },
    }),
    typeof prisma.notification?.deleteMany === "function"
      ? prisma.notification.deleteMany({
          where: {
            OR: [
              { readAt: { not: null, lt: readNotifBefore } },
              { createdAt: { lt: unreadNotifBefore } },
            ],
          },
        })
      : Promise.resolve({ count: 0 }),
  ]);

  const result: DailyMaintenanceResult = {
    purgedSessions: sessionsRes.count,
    clearedExpiredOtps: otpsRes.count,
    clearedExpiredResetTokens: resetTokensRes.count,
    prunedNotifications: notifRes.count,
    ranAt: now.toISOString(),
    durationMs: Date.now() - startedAt,
  };

  logger?.info(result, "Daily maintenance cron job completed");
  return result;
}

export function startDailyCronJob(options: {
  prisma: PrismaClient;
  schedule?: string;
  timezone?: string;
  enabled?: boolean;
  logger?: CronLogger;
}): {
  task: ScheduledTask | null;
  triggerNow: () => Promise<DailyMaintenanceResult>;
} {
  const schedule = options.schedule ?? DAILY_CRON_DEFAULT_SCHEDULE;
  if (!cron.validate(schedule)) {
    throw new Error(`Invalid daily cron expression: "${schedule}"`);
  }

  let running = false;
  const triggerNow = async (): Promise<DailyMaintenanceResult> => {
    if (running) {
      return {
        purgedSessions: 0,
        clearedExpiredOtps: 0,
        clearedExpiredResetTokens: 0,
        prunedNotifications: 0,
        ranAt: new Date().toISOString(),
        durationMs: 0,
      };
    }
    running = true;
    try {
      return await runDailyMaintenanceJob(options.prisma, options.logger);
    } finally {
      running = false;
    }
  };

  if (options.enabled === false) {
    return { task: null, triggerNow };
  }

  const task = cron.schedule(
    schedule,
    () => {
      void triggerNow().catch((err) => {
        options.logger?.error({ err }, "Daily maintenance cron job failed");
      });
    },
    {
      timezone: options.timezone ?? "UTC",
    }
  );

  options.logger?.info(
    { schedule, timezone: options.timezone ?? "UTC" },
    "Registered daily maintenance cron job (runs once per day)"
  );

  return { task, triggerNow };
}
