import { Queue, UnrecoverableError, Worker, type ConnectionOptions } from "bullmq";
import * as webPush from "web-push";
import { env } from "../../config/env";
import type { PrismaClient } from "../../generated/prisma/client";

export interface PushJobPayload {
  subscriptionId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  payload: {
    type: string;
    title: string;
    body: string;
    url: string;
  };
}

export interface PushDispatcher {
  enqueue(jobs: PushJobPayload[]): Promise<void>;
  close(): Promise<void>;
}

export type PushSendFn = (
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
  payload: string
) => Promise<unknown>;

export async function deliverPushWithCleanup(
  job: PushJobPayload,
  prisma: PrismaClient,
  sendFn: PushSendFn = (sub, body) => webPush.sendNotification(sub, body)
): Promise<void> {
  try {
    await sendFn(
      {
        endpoint: job.endpoint,
        keys: { p256dh: job.p256dh, auth: job.auth },
      },
      JSON.stringify(job.payload)
    );
  } catch (err: unknown) {
    const statusCode =
      typeof err === "object" && err !== null && "statusCode" in err
        ? Number((err as { statusCode?: unknown }).statusCode)
        : 0;

    if (statusCode === 404 || statusCode === 410) {
      await prisma.pushSubscription
        .deleteMany({ where: { endpoint: job.endpoint } })
        .catch(() => undefined);
      throw new UnrecoverableError(`Push subscription gone (${statusCode})`);
    }

    throw err;
  }
}

export class BullMqPushDispatcher implements PushDispatcher {
  private readonly queue: Queue<PushJobPayload>;
  private readonly worker: Worker<PushJobPayload>;

  constructor(prisma: PrismaClient, redisUrl = env.REDIS_URL) {
    if (env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY && env.VAPID_SUBJECT) {
      webPush.setVapidDetails(
        env.VAPID_SUBJECT,
        env.VAPID_PUBLIC_KEY,
        env.VAPID_PRIVATE_KEY
      );
    }

    const parsed = new URL(redisUrl);
    const connection: ConnectionOptions = {
      host: parsed.hostname,
      port: Number(parsed.port || 6379),
      ...(parsed.password ? { password: decodeURIComponent(parsed.password) } : {}),
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    };

    this.queue = new Queue<PushJobPayload>("kcalio-web-push", {
      connection,
      defaultJobOptions: {
        attempts: 4,
        backoff: { type: "exponential", delay: 2000 },
        removeOnComplete: 100,
        removeOnFail: 200,
      },
    });

    this.worker = new Worker<PushJobPayload>(
      "kcalio-web-push",
      async (job) => {
        await deliverPushWithCleanup(job.data, prisma);
      },
      { connection, concurrency: 5 }
    );

    this.worker.on("error", () => undefined);
    this.queue.on("error", () => undefined);
  }

  async enqueue(jobs: PushJobPayload[]): Promise<void> {
    if (
      jobs.length === 0 ||
      !env.VAPID_PUBLIC_KEY ||
      !env.VAPID_PRIVATE_KEY ||
      !env.VAPID_SUBJECT
    ) {
      return;
    }

    await this.queue.addBulk(
      jobs.map((data) => ({
        name: "send-push",
        data,
      }))
    );
  }

  async close(): Promise<void> {
    await Promise.allSettled([this.worker.close(), this.queue.close()]);
  }
}

export class NoopPushDispatcher implements PushDispatcher {
  async enqueue(): Promise<void> {
    return;
  }
  async close(): Promise<void> {
    return;
  }
}
