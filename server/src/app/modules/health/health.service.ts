import { HEALTH_SERVICE_NAME, HEALTH_STATUS } from "./health.constant";
import type {
  HealthDependencies,
  HealthResponseDTO,
} from "./health.interface";

export class HealthService {
  constructor(private readonly deps: HealthDependencies) {}

  async checkHealth(): Promise<{ statusCode: 200 | 503; payload: HealthResponseDTO }> {
    const [postgres, redis] = await Promise.all([
      this.deps.pingPostgres(),
      this.deps.cache.ping(),
    ]);

    const healthy = postgres.ok && redis.ok;
    const payload: HealthResponseDTO = {
      status: healthy ? HEALTH_STATUS.OK : HEALTH_STATUS.DEGRADED,
      service: HEALTH_SERVICE_NAME,
      dependencies: { postgres, redis },
      timestamp: new Date().toISOString(),
    };

    return {
      statusCode: healthy ? 200 : 503,
      payload,
    };
  }
}
