import { describe, expect, it, vi } from "vitest";
import cron from "node-cron";
import type { PrismaClient } from "../src/app/generated/prisma/client";
import {
  DAILY_CRON_DEFAULT_SCHEDULE,
  runDailyMaintenanceJob,
  startDailyCronJob,
} from "../src/app/cron/daily.cron";
import { renderEmailTemplate } from "../src/app/lib/email";

describe("EJS email templates", () => {
  it("renders otp-verification template and escapes HTML inputs", async () => {
    const html = await renderEmailTemplate("otp-verification", {
      name: "Ayaan <script>alert(1)</script>",
      otp: "482910",
      purpose: "verify your password reset",
      expiresMinutes: 15,
    });

    expect(html).toContain("482910");
    expect(html).toContain("Kcalio");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("renders password-reset, password-changed, welcome, and daily-digest templates", async () => {
    const resetHtml = await renderEmailTemplate("password-reset", {
      name: "Nadia",
      resetUrl: "http://localhost:3000/reset-password?token=abc",
      otp: "123456",
      expiresMinutes: 30,
    });
    expect(resetHtml).toContain("Reset Password");
    expect(resetHtml).toContain("123456");

    const changedHtml = await renderEmailTemplate("password-changed", {
      name: "Nadia",
      changedAt: "Tue, 22 Dec 2026 00:00:00 GMT",
    });
    expect(changedHtml).toContain("Password changed successfully");

    const welcomeHtml = await renderEmailTemplate("welcome", {
      name: "Nadia",
      dailyCalorieGoal: 1850,
    });
    expect(welcomeHtml).toContain("1850 kcal");

    const digestHtml = await renderEmailTemplate("daily-digest", {
      name: "Nadia",
      dateLabel: "Dec 22, 2026",
      totalKcal: 1720,
      dailyCalorieGoal: 1850,
      mealCount: 4,
    });
    expect(digestHtml).toContain("1720 kcal");
    expect(digestHtml).toContain("4");
  });
});

describe("Daily cron job", () => {
  it("uses a valid once-per-day cron schedule by default", () => {
    expect(DAILY_CRON_DEFAULT_SCHEDULE).toBe("0 0 * * *");
    expect(cron.validate(DAILY_CRON_DEFAULT_SCHEDULE)).toBe(true);
  });

  it("purges expired sessions and scrubs expired OTP/reset secrets", async () => {
    const sessionDeleteMany = vi.fn(async () => ({ count: 3 }));
    const accountUpdateMany = vi
      .fn()
      .mockResolvedValueOnce({ count: 2 })
      .mockResolvedValueOnce({ count: 1 });

    const mockPrisma = {
      session: { deleteMany: sessionDeleteMany },
      account: { updateMany: accountUpdateMany },
    } as unknown as PrismaClient;

    const result = await runDailyMaintenanceJob(mockPrisma);
    expect(result.purgedSessions).toBe(3);
    expect(result.clearedExpiredOtps).toBe(2);
    expect(result.clearedExpiredResetTokens).toBe(1);
    expect(sessionDeleteMany).toHaveBeenCalledTimes(1);
    expect(accountUpdateMany).toHaveBeenCalledTimes(2);

    const handle = startDailyCronJob({
      prisma: mockPrisma,
      schedule: DAILY_CRON_DEFAULT_SCHEDULE,
      enabled: false,
    });
    expect(handle.task).toBeNull();
  });
});
