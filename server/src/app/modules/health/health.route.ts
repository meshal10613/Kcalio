import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { HealthController } from "./health.controller";
import type { HealthDependencies } from "./health.interface";
import { HealthService } from "./health.service";
import { healthResponseSchema } from "./health.validation";

export function createHealthRoutes(deps: HealthDependencies): FastifyPluginAsyncZod {
  const healthService = new HealthService(deps);
  const controller = new HealthController(healthService);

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
      controller.checkHealth
    );
  };
}
