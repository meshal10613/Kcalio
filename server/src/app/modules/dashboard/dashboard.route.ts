import type { FastifyReply, FastifyRequest } from "fastify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { errorResponseSchema } from "../auth/auth.validation";
import { DashboardController } from "./dashboard.controller";
import type { DashboardService } from "./dashboard.service";
import {
  dashboardStatsQuerySchema,
  dashboardStatsResponseSchema,
} from "./dashboard.validation";

export function createDashboardRoutes(
  dashboardService: DashboardService,
  authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>
): FastifyPluginAsyncZod {
  const controller = new DashboardController(dashboardService);

  return async (app) => {
    app.addHook("preHandler", authenticate);

    app.get(
      "/stats",
      {
        schema: {
          tags: ["Dashboard"],
          summary: "Get daily calorie summary, stacked meal periods, category breakdown, and 7-day trend",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          querystring: dashboardStatsQuerySchema,
          response: {
            200: dashboardStatsResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      controller.getStats
    );
  };
}
