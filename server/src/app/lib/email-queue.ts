import { Queue, Worker, type ConnectionOptions } from "bullmq";
import { env } from "../config/env";
import { sendOtpEmail, sendPasswordResetEmail } from "./email";

export type EmailJobPayload =
  | {
      kind: "password-reset";
      to: string;
      name: string;
      resetUrl: string;
      otp?: string;
    }
  | {
      kind: "otp";
      to: string;
      name: string;
      otp: string;
      purpose: string;
      expiresMinutes?: number;
    };

export interface EmailDispatcher {
  enqueue(job: EmailJobPayload): Promise<void>;
  close(): Promise<void>;
}

export class AsyncFireAndForgetEmailDispatcher implements EmailDispatcher {
  async enqueue(job: EmailJobPayload): Promise<void> {
    if (job.kind === "password-reset") {
      void sendPasswordResetEmail({
        to: job.to,
        name: job.name,
        resetUrl: job.resetUrl,
        otp: job.otp,
      }).catch(() => undefined);
      return;
    }

    void sendOtpEmail({
      to: job.to,
      name: job.name,
      otp: job.otp,
      purpose: job.purpose,
      expiresMinutes: job.expiresMinutes,
    }).catch(() => undefined);
  }

  async close(): Promise<void> {}
}

export class BullMqEmailDispatcher implements EmailDispatcher {
  private readonly queue: Queue<EmailJobPayload>;
  private readonly worker: Worker<EmailJobPayload>;

  constructor(redisUrl = env.REDIS_URL) {
    const parsed = new URL(redisUrl);
    const connection: ConnectionOptions = {
      host: parsed.hostname,
      port: Number(parsed.port || 6379),
      ...(parsed.password ? { password: decodeURIComponent(parsed.password) } : {}),
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    };

    this.queue = new Queue<EmailJobPayload>("kcalio-email", {
      connection,
      defaultJobOptions: {
        attempts: 4,
        backoff: { type: "exponential", delay: 2000 },
        removeOnComplete: 100,
        removeOnFail: 200,
      },
    });

    this.worker = new Worker<EmailJobPayload>(
      "kcalio-email",
      async (job) => {
        const data = job.data;
        if (data.kind === "password-reset") {
          await sendPasswordResetEmail({
            to: data.to,
            name: data.name,
            resetUrl: data.resetUrl,
            otp: data.otp,
          });
        } else {
          await sendOtpEmail({
            to: data.to,
            name: data.name,
            otp: data.otp,
            purpose: data.purpose,
            expiresMinutes: data.expiresMinutes,
          });
        }
      },
      { connection, concurrency: 5 }
    );

    this.worker.on("error", () => undefined);
    this.queue.on("error", () => undefined);
  }

  async enqueue(job: EmailJobPayload): Promise<void> {
    await this.queue.add(job.kind, job);
  }

  async close(): Promise<void> {
    await Promise.all([
      this.worker.close().catch(() => undefined),
      this.queue.close().catch(() => undefined),
    ]);
  }
}
