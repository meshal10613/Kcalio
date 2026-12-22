import Fastify, { type FastifyInstance } from "fastify";
import {
  hasZodFastifySchemaValidationErrors,
  isResponseSerializationError,
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";
import type { Redis } from "ioredis";
import { env } from "./app/config/env";
import type { PrismaClient } from "./app/generated/prisma/client";
import type { CacheService } from "./app/lib/cache";
import { AppError } from "./app/lib/errors";
import { pingPostgres, prisma as defaultPrisma } from "./app/lib/prisma";
import { RedisCacheService } from "./app/lib/redis";
import { createAuthGuards } from "./app/plugins/auth";
import { registerRateLimitPlugin } from "./app/plugins/rate-limit";
import { registerSecurityPlugins } from "./app/plugins/security";
import { registerSwaggerPlugins } from "./app/plugins/swagger";
import { createAuthRoutes } from "./app/modules/auth/auth.route";
import { AuthService } from "./app/modules/auth/auth.service";
import { createDashboardRoutes } from "./app/modules/dashboard/dashboard.route";
import { DashboardService } from "./app/modules/dashboard/dashboard.service";
import { createFoodsRoutes } from "./app/modules/foods/foods.route";
import { FoodsService } from "./app/modules/foods/foods.service";
import { createHealthRoutes } from "./app/modules/health/health.route";
import { createMealsRoutes } from "./app/modules/meals/meals.route";
import { MealsService } from "./app/modules/meals/meals.service";
import { createMetricsRoutes } from "./app/modules/metrics/metrics.route";
import { MetricsService } from "./app/modules/metrics/metrics.service";
import { createUsersRoutes } from "./app/modules/users/users.route";
import { UsersService } from "./app/modules/users/users.service";
import { createWorkoutsRoutes } from "./app/modules/workouts/workouts.route";
import { WorkoutsService } from "./app/modules/workouts/workouts.service";

export interface BuildAppOptions {
  prisma?: PrismaClient;
  cache?: CacheService;
  redisClient?: Redis;
  pingPostgres?: () => Promise<{ ok: boolean; latencyMs: number }>;
  enableRateLimit?: boolean;
  enableSwagger?: boolean;
  logger?: boolean;
}

export async function buildApp(options: BuildAppOptions = {}): Promise<{
  app: FastifyInstance;
  cache: CacheService;
}> {
  const prisma = options.prisma ?? defaultPrisma;
  const cache = options.cache ?? new RedisCacheService();
  const redisClient =
    options.redisClient ??
    (cache instanceof RedisCacheService ? cache.client : undefined);

  const redactConfig = {
    paths: [
      "req.headers.cookie",
      "req.headers.authorization",
      'res.headers["set-cookie"]',
    ],
    censor: "[REDACTED]",
  };

  const app = Fastify({
    trustProxy: true,
    bodyLimit: 262_144,
    logger:
      options.logger === false
        ? false
        : env.NODE_ENV === "development"
          ? {
              level: env.LOG_LEVEL,
              redact: redactConfig,
              transport: {
                target: "pino-pretty",
                options: {
                  colorize: true,
                  translateTime: "HH:MM:ss",
                  ignore: "pid,hostname",
                },
              },
            }
          : {
              level: env.LOG_LEVEL,
              redact: redactConfig,
            },
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await registerSecurityPlugins(app);

  if (options.enableRateLimit !== false) {
    await registerRateLimitPlugin(app, redisClient);
  }

  if (options.enableSwagger !== false) {
    await registerSwaggerPlugins(app);
  }

  app.setErrorHandler((error, request, reply) => {
    if (hasZodFastifySchemaValidationErrors(error)) {
      const firstIssue = error.validation[0];
      return reply.code(400).send({
        error: firstIssue?.message || "Invalid request payload.",
        code: "VALIDATION_ERROR",
      });
    }

    if (isResponseSerializationError(error)) {
      request.log.error({ err: error }, "Response serialization failed");
      return reply.code(500).send({
        error: "Internal server error.",
        code: "SERIALIZATION_ERROR",
      });
    }

    if (error instanceof AppError) {
      return reply.code(error.statusCode).send({
        error: error.message,
        code: error.code,
        ...(error.details ?? {}),
      });
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "statusCode" in error &&
      typeof (error as { statusCode?: unknown }).statusCode === "number"
    ) {
      const fastifyErr = error as { statusCode: number; message?: string; code?: string };
      if (fastifyErr.statusCode < 500) {
        return reply.code(fastifyErr.statusCode).send({
          error: fastifyErr.message || "Request error.",
          code: fastifyErr.code,
        });
      }
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      typeof (error as { code?: unknown }).code === "string"
    ) {
      const prismaCode = (error as { code: string }).code;
      if (prismaCode === "P2002") {
        return reply.code(409).send({
          error: "A record with that identifier already exists.",
          code: "CONFLICT",
        });
      }
      if (prismaCode === "P2025") {
        return reply.code(404).send({
          error: "Requested record was not found.",
          code: "NOT_FOUND",
        });
      }
    }

    request.log.error({ err: error }, "Unhandled server error");
    return reply.code(500).send({
      error: "Internal server error.",
      code: "INTERNAL_ERROR",
    });
  });

  const { authenticate, requireRole } = createAuthGuards(cache, prisma);
  const authService = new AuthService(prisma, cache);
  const usersService = new UsersService(prisma, cache, authService);
  const foodsService = new FoodsService(prisma, cache);
  const mealsService = new MealsService(prisma, cache);
  const dashboardService = new DashboardService(prisma, cache);
  const metricsService = new MetricsService(prisma, cache);
  const workoutsService = new WorkoutsService(prisma, cache);

  await app.register(
    async (api) => {
      await api.register(
        createHealthRoutes({
          pingPostgres: options.pingPostgres ?? pingPostgres,
          cache,
        })
      );
      await api.register(createAuthRoutes(authService), { prefix: "/auth" });
      await api.register(createUsersRoutes(usersService, authenticate, requireRole), {
        prefix: "/users",
      });
      await api.register(createFoodsRoutes(foodsService, authenticate), {
        prefix: "/foods",
      });
      await api.register(createMealsRoutes(mealsService, authenticate), {
        prefix: "/meals",
      });
      await api.register(createDashboardRoutes(dashboardService, authenticate), {
        prefix: "/dashboard",
      });
      await api.register(createMetricsRoutes(metricsService, authenticate), {
        prefix: "/metrics",
      });
      await api.register(createWorkoutsRoutes(workoutsService, authenticate), {
        prefix: "/workouts",
      });
    },
    { prefix: "/api" }
  );

  return { app, cache };
}
