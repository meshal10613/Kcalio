import type { z } from "zod";
import type { CacheService } from "../../lib/cache";
import type {
  healthDependencySchema,
  healthResponseSchema,
} from "./health.validation";

export type HealthDependencyStatus = z.infer<typeof healthDependencySchema>;
export type HealthResponseDTO = z.infer<typeof healthResponseSchema>;

export interface HealthDependencies {
  pingPostgres: () => Promise<HealthDependencyStatus>;
  cache: CacheService;
}
