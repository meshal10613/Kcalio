import { env } from "../../config/env";
import { ForbiddenError, NotFoundError } from "../../lib/errors";
import type { PrismaClient } from "../../../generated/prisma/client";
import type { SettingsService } from "../settings/settings.service";
import type { PushDispatcher, PushJobPayload } from "./notifications.queue";

export interface NotificationDTO {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  url: string;
  readAt: string | null;
  createdAt: string;
}

function toNotificationDTO(row: {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  url: string;
  readAt: Date | null;
  createdAt: Date;
}): NotificationDTO {
  return {
    id: row.id,
    userId: row.userId,
    type: row.type,
    title: row.title,
    body: row.body,
    url: row.url,
    readAt: row.readAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

export class NotificationsService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly pushDispatcher: PushDispatcher,
    private readonly settings?: SettingsService
  ) {}

  getPublicKey(): { publicKey: string | null } {
    return {
      publicKey: env.VAPID_PUBLIC_KEY || null,
    };
  }

  async upsertSubscription(
    userId: string,
    input: { endpoint: string; keys: { p256dh: string; auth: string } },
    userAgent?: string | null
  ): Promise<{ subscribed: true; endpoint: string }> {
    const siteSettings = await this.settings?.getSettings();
    if (siteSettings && !siteSettings.pushNotificationsEnabled) {
      throw new ForbiddenError(
        "Push notifications are currently disabled by the administrator.",
        "PUSH_NOTIFICATIONS_DISABLED"
      );
    }

    await this.prisma.pushSubscription.upsert({
      where: { endpoint: input.endpoint },
      update: {
        userId,
        p256dh: input.keys.p256dh,
        auth: input.keys.auth,
        userAgent: userAgent?.slice(0, 500) ?? null,
      },
      create: {
        userId,
        endpoint: input.endpoint,
        p256dh: input.keys.p256dh,
        auth: input.keys.auth,
        userAgent: userAgent?.slice(0, 500) ?? null,
      },
    });

    return { subscribed: true, endpoint: input.endpoint };
  }

  async removeSubscription(
    userId: string,
    endpoint: string
  ): Promise<{ unsubscribed: true }> {
    await this.prisma.pushSubscription.deleteMany({
      where: { userId, endpoint },
    });
    return { unsubscribed: true };
  }

  async listNotifications(
    userId: string,
    query: { cursor?: string; limit?: number }
  ): Promise<{
    notifications: NotificationDTO[];
    unreadCount: number;
    nextCursor: string | null;
  }> {
    const limit = query.limit ?? 20;

    const [rows, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        take: limit + 1,
        ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      }),
      this.prisma.notification.count({
        where: { userId, readAt: null },
      }),
    ]);

    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? pageRows[pageRows.length - 1]?.id ?? null : null;

    return {
      notifications: pageRows.map(toNotificationDTO),
      unreadCount,
      nextCursor,
    };
  }

  async markRead(
    userId: string,
    id: string
  ): Promise<{ notification: NotificationDTO }> {
    const existing = await this.prisma.notification.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundError("Notification not found.");
    }

    if (existing.readAt) {
      return { notification: toNotificationDTO(existing) };
    }

    const updated = await this.prisma.notification.update({
      where: { id: existing.id },
      data: { readAt: new Date() },
    });
    return { notification: toNotificationDTO(updated) };
  }

  async markAllRead(userId: string): Promise<{ updatedCount: number }> {
    const res = await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
    return { updatedCount: res.count };
  }

  /**
   * Persists Notification rows first (source of truth), then dispatches Web Push
   * asynchronously without blocking the caller's HTTP response.
   */
  async notifyUsers(
    userIds: string[],
    payload: { type: string; title: string; body: string; url: string }
  ): Promise<void> {
    const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));
    if (uniqueIds.length === 0) return;

    await this.prisma.notification.createMany({
      data: uniqueIds.map((userId) => ({
        userId,
        type: payload.type,
        title: payload.title,
        body: payload.body,
        url: payload.url,
      })),
    });

    const siteSettings = await this.settings?.getSettings();
    if (siteSettings && !siteSettings.pushNotificationsEnabled) {
      return;
    }

    const subscriptions = await this.prisma.pushSubscription.findMany({
      where: { userId: { in: uniqueIds } },
      select: { id: true, endpoint: true, p256dh: true, auth: true },
    });

    if (subscriptions.length === 0) return;

    const jobs: PushJobPayload[] = subscriptions.map((sub) => ({
      subscriptionId: sub.id,
      endpoint: sub.endpoint,
      p256dh: sub.p256dh,
      auth: sub.auth,
      payload,
    }));

    void this.pushDispatcher.enqueue(jobs).catch(() => undefined);
  }
}
