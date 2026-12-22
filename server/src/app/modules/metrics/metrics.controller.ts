import type { FastifyReply, FastifyRequest } from "fastify";
import type {
  MetricIdParams,
  MetricsHistoryQuery,
  UpsertBodyMetricBody,
} from "./metrics.interface";
import type { MetricsService } from "./metrics.service";

export class MetricsController {
  constructor(private readonly metricsService: MetricsService) {}

  listHistory = async (
    request: FastifyRequest<{ Querystring: MetricsHistoryQuery }>,
    reply: FastifyReply
  ) => {
    const history = await this.metricsService.listHistory(
      request.authUser!.sub,
      request.query.range ?? "30d"
    );
    return reply.code(200).send(history);
  };

  upsertDailyMetric = async (
    request: FastifyRequest<{ Body: UpsertBodyMetricBody }>,
    reply: FastifyReply
  ) => {
    const metric = await this.metricsService.upsertDailyMetric(
      request.authUser!.sub,
      request.body
    );
    return reply.code(200).send({ metric });
  };

  deleteMetric = async (
    request: FastifyRequest<{ Params: MetricIdParams }>,
    reply: FastifyReply
  ) => {
    const result = await this.metricsService.deleteMetric(
      request.authUser!.sub,
      request.params.id
    );
    return reply.code(200).send(result);
  };
}
