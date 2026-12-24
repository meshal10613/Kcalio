import { Queue, Worker } from "bullmq";
import { env } from "../config/env";
import { sendOtpEmail, sendPasswordResetEmail, sendWelcomeEmail } from "./email";
import { parseBullMqConnection } from "./redis";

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
    }
  | {
      kind: "welcome";
      to: string;
      name: string;
      dailyCalorieGoal: number;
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

    if (job.kind === "welcome") {
      void sendWelcomeEmail({
        to: job.to,
        name: job.name,
        dailyCalorieGoal: job.dailyCalorieGoal,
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
    const connection = parseBullMqConnection(redisUrl);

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
        } else if (data.kind === "welcome") {
          await sendWelcomeEmail({
            to: data.to,
            name: data.name,
            dailyCalorieGoal: data.dailyCalorieGoal,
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
