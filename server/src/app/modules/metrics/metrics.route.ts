import type { FastifyReply, FastifyRequest } from "fastify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import type { Role } from "../../lib/nutrition";
import { errorResponseSchema } from "../auth/auth.validation";
import { MetricsController } from "./metrics.controller";
import type { MetricsService } from "./metrics.service";
import {
  bodyMetricResponseSchema,
  bodyMetricsHistoryResponseSchema,
  deleteMetricResponseSchema,
  metricIdParamsSchema,
  metricsHistoryQuerySchema,
  upsertBodyMetricBodySchema,
} from "./metrics.validation";

export function createMetricsRoutes(
  metricsService: MetricsService,
  authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>,
  requireRole: (...allowedRoles: Role[]) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>
): FastifyPluginAsyncZod {
  const controller = new MetricsController(metricsService);
  const requireUser = requireRole("USER");

  return async (app) => {
    app.addHook("preHandler", authenticate);
    app.addHook("preHandler", requireUser);

    app.get(
      "/",
      {
        schema: {
          tags: ["Body Metrics"],
          summary: "List daily weight, height, BMI, and BMR history by time range",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          querystring: metricsHistoryQuerySchema,
          response: {
            200: bodyMetricsHistoryResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      controller.listHistory
    );

    app.put(
      "/",
      {
        schema: {
          tags: ["Body Metrics"],
          summary: "Create or update weight & height for a specific date",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          body: upsertBodyMetricBodySchema,
          response: {
            200: bodyMetricResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      controller.upsertDailyMetric
    );

    app.delete(
      "/:id",
      {
        schema: {
          tags: ["Body Metrics"],
          summary: "Delete a body metric history entry",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          params: metricIdParamsSchema,
          response: {
            200: deleteMetricResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
            404: errorResponseSchema,
          },
        },
      },
      controller.deleteMetric
    );
  };
}
