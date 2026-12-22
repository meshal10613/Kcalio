import { z } from "zod";

export const healthDependencySchema = z.object({
  ok: z.boolean(),
  latencyMs: z.number(),
});

export const healthResponseSchema = z.object({
  status: z.enum(["ok", "degraded"]),
  service: z.string(),
  dependencies: z.object({
    postgres: healthDependencySchema,
    redis: healthDependencySchema,
  }),
  timestamp: z.string(),
});
