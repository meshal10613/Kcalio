import type { FastifyReply, FastifyRequest } from "fastify";
import type { DashboardStatsQuery } from "./dashboard.interface";
import type { DashboardService } from "./dashboard.service";

export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  getStats = async (
    request: FastifyRequest<{ Querystring: DashboardStatsQuery }>,
    reply: FastifyReply
  ) => {
    const stats = await this.dashboardService.getStats(
      request.authUser!.sub,
      request.query.date
    );
    return reply.code(200).send(stats);
  };
}
