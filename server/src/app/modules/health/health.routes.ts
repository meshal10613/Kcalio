import { z } from "zod";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import type { CacheService } from "../../lib/cache";

const healthDependencySchema = z.object({
  ok: z.boolean(),
  latencyMs: z.number(),
});

const healthResponseSchema = z.object({
  status: z.enum(["ok", "degraded"]),
  service: z.string(),
  dependencies: z.object({
    postgres: healthDependencySchema,
    redis: healthDependencySchema,
  }),
  timestamp: z.string(),
});

export function createHealthRoutes(deps: {
  pingPostgres: () => Promise<{ ok: boolean; latencyMs: number }>;
  cache: CacheService;
}): FastifyPluginAsyncZod {
  return async (app) => {
    app.get(
      "/health",
      {
        config: { rateLimit: false },
        schema: {
          tags: ["Health"],
          summary: "Check API, PostgreSQL, and Redis health",
          response: {
            200: healthResponseSchema,
            503: healthResponseSchema,
          },
        },
      },
      async (_request, reply) => {
        const [postgres, redis] = await Promise.all([
          deps.pingPostgres(),
          deps.cache.ping(),
        ]);

        const healthy = postgres.ok && redis.ok;
        const payload = {
          status: healthy ? ("ok" as const) : ("degraded" as const),
          service: "kcalio-server",
          dependencies: { postgres, redis },
          timestamp: new Date().toISOString(),
        };

        return reply.code(healthy ? 200 : 503).send(payload);
      }
    );
  };
}
