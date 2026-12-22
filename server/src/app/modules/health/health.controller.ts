import type { FastifyReply, FastifyRequest } from "fastify";
import type { HealthService } from "./health.service";

export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  checkHealth = async (_request: FastifyRequest, reply: FastifyReply) => {
    const { statusCode, payload } = await this.healthService.checkHealth();
    return reply.code(statusCode).send(payload);
  };
}
