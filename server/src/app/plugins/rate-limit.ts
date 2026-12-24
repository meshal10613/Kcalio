import rateLimit from "@fastify/rate-limit";
import type { FastifyInstance } from "fastify";
import type { Redis } from "ioredis";
import { env } from "../config/env";
import { resolveVerifiedAccessToken } from "./auth";

export async function registerRateLimitPlugin(
  app: FastifyInstance,
  redisClient?: Redis
): Promise<void> {
  if (redisClient && redisClient.status === "wait") {
    try {
      await redisClient.connect();
    } catch {
      // Allow server startup to proceed; skipOnError bypasses Redis while reconnecting
    }
  }

  await app.register(rateLimit, {
    global: true,
    max: env.RATE_LIMIT_MAX,
    timeWindow: env.RATE_LIMIT_WINDOW_MS,
    skipOnError: true,
    nameSpace: "kcalio:rl:",
    ...(redisClient ? { redis: redisClient } : {}),
    keyGenerator: async (request) => {
      if (request.authUser?.sub) {
        return `user:${request.authUser.sub}`;
      }
      const payload = await resolveVerifiedAccessToken(request);
      if (payload?.sub) {
        return `user:${payload.sub}`;
      }
      return `ip:${request.ip}`;
    },
    errorResponseBuilder: (_req, context) => ({
      error: `Too many requests. Please retry after ${context.after}.`,
      code: "RATE_LIMIT_EXCEEDED",
      statusCode: 429,
    }),
  });
}
