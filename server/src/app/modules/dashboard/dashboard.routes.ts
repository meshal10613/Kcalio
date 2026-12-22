import type { FastifyReply, FastifyRequest } from "fastify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { errorResponseSchema } from "../auth/auth.schemas";
import {
  dashboardStatsQuerySchema,
  dashboardStatsResponseSchema,
} from "./dashboard.schemas";
import type { DashboardService } from "./dashboard.service";

export function createDashboardRoutes(
  dashboardService: DashboardService,
  authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>
): FastifyPluginAsyncZod {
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
      async (request, reply) => {
        const stats = await dashboardService.getStats(
          request.authUser!.sub,
          request.query.date
        );
        return reply.code(200).send(stats);
      }
    );
  };
}
