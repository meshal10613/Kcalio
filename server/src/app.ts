import fs from "node:fs/promises";
import path from "node:path";
import multipart from "@fastify/multipart";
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
import { AppError, ServiceUnavailableError } from "./app/lib/errors";
import { verifyAccessToken } from "./app/lib/tokens";
import { MAX_IMAGE_BYTES } from "./app/lib/images";
import {
  AsyncFireAndForgetEmailDispatcher,
  BullMqEmailDispatcher,
  type EmailDispatcher,
} from "./app/lib/email-queue";
import { pingPostgres, prisma as defaultPrisma } from "./app/lib/prisma";
import { RedisCacheService } from "./app/lib/redis";
import {
  LocalStorageService,
  createStorageService,
  type StorageService,
} from "./app/lib/storage";
import { createAuthGuards, extractAccessToken } from "./app/plugins/auth";
import { registerRateLimitPlugin } from "./app/plugins/rate-limit";
import { registerSecurityPlugins } from "./app/plugins/security";
import { registerSwaggerPlugins } from "./app/plugins/swagger";
import { createAuthRoutes } from "./app/modules/auth/auth.route";
import { AuthService } from "./app/modules/auth/auth.service";
import { createDashboardRoutes } from "./app/modules/dashboard/dashboard.route";
import { DashboardService } from "./app/modules/dashboard/dashboard.service";
import {
  createAdminFoodRequestsRoutes,
  createAdminFoodsRoutes,
  createFoodRequestsRoutes,
  createFoodsRoutes,
} from "./app/modules/foods/foods.route";
import { FoodsService } from "./app/modules/foods/foods.service";
import { createHealthRoutes } from "./app/modules/health/health.route";
import { createMealsRoutes } from "./app/modules/meals/meals.route";
import { MealsService } from "./app/modules/meals/meals.service";
import {
  BullMqPushDispatcher,
  NoopPushDispatcher,
  type PushDispatcher,
} from "./app/modules/notifications/notifications.queue";
import {
  createNotificationsRoutes,
  createPushRoutes,
} from "./app/modules/notifications/notifications.route";
import { NotificationsService } from "./app/modules/notifications/notifications.service";
import { createMetricsRoutes } from "./app/modules/metrics/metrics.route";
import { MetricsService } from "./app/modules/metrics/metrics.service";
import {
  createAdminSettingsRoutes,
  createPublicSettingsRoutes,
} from "./app/modules/settings/settings.route";
import { SettingsService } from "./app/modules/settings/settings.service";
import { createUsersRoutes } from "./app/modules/users/users.route";
import { UsersService } from "./app/modules/users/users.service";
import {
  createAdminExercisesRoutes,
  createWorkoutsRoutes,
} from "./app/modules/workouts/workouts.route";
import { WorkoutsService } from "./app/modules/workouts/workouts.service";

export interface BuildAppOptions {
  prisma?: PrismaClient;
  cache?: CacheService;
  storage?: StorageService;
  pushDispatcher?: PushDispatcher;
  emailDispatcher?: EmailDispatcher;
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
    trustProxy: env.TRUSTED_PROXIES_LIST.length > 0 ? env.TRUSTED_PROXIES_LIST : false,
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

  await app.register(multipart, {
    limits: {
      fileSize: MAX_IMAGE_BYTES,
      files: 1,
      fields: 20,
    },
  });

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

  const storage = options.storage ?? createStorageService();
  const pushDispatcher =
    options.pushDispatcher ??
    (env.NODE_ENV === "test"
      ? new NoopPushDispatcher()
      : new BullMqPushDispatcher(prisma));
  const emailDispatcher =
    options.emailDispatcher ??
    (env.NODE_ENV === "test"
      ? new AsyncFireAndForgetEmailDispatcher()
      : new BullMqEmailDispatcher());

  app.addHook("onClose", async () => {
    await Promise.all([pushDispatcher.close(), emailDispatcher.close()]);
  });

  const settingsService = new SettingsService(prisma, cache);
  const { authenticate, requireRole } = createAuthGuards(
    cache,
    prisma,
    settingsService
  );
  const authService = new AuthService(
    prisma,
    cache,
    settingsService,
    emailDispatcher
  );
  const usersService = new UsersService(
    prisma,
    cache,
    authService,
    settingsService
  );
  const notificationsService = new NotificationsService(
    prisma,
    pushDispatcher,
    settingsService
  );

  app.addHook("preHandler", async (request) => {
    const routeUrl = request.routeOptions?.url ?? request.url.split("?")[0] ?? "";
    if (
      !routeUrl.startsWith("/api/v1/") ||
      routeUrl === "/api/v1/health" ||
      routeUrl === "/api/v1/settings/public" ||
      routeUrl.startsWith("/api/v1/auth/")
    ) {
      return;
    }

    const siteSettings = await settingsService.getSettings();
    if (!siteSettings.maintenanceMode) {
      return;
    }

    const rawToken = extractAccessToken(request);
    if (rawToken) {
      const payload = await verifyAccessToken(rawToken);
      if (payload?.role === "ADMIN") {
        return;
      }
    }

    throw new ServiceUnavailableError(
      "Kcalio is currently undergoing maintenance. Please try again later.",
      "MAINTENANCE_MODE"
    );
  });
  const foodsService = new FoodsService(
    prisma,
    cache,
    storage,
    notificationsService,
    settingsService
  );
  const mealsService = new MealsService(prisma, cache);
  const dashboardService = new DashboardService(prisma, cache);
  const metricsService = new MetricsService(prisma, cache);
  const workoutsService = new WorkoutsService(prisma, cache);

  if (storage instanceof LocalStorageService) {
    app.get("/uploads/:filename", async (request, reply) => {
      const { filename } = request.params as { filename: string };
      if (filename.includes("..") || !/^[a-zA-Z0-9._-]+\.webp$/.test(filename)) {
        return reply.code(404).send({ error: "Not found" });
      }
      const rootDir = path.resolve(storage.rootDir);
      const filePath = path.resolve(rootDir, filename);
      if (!filePath.startsWith(rootDir + path.sep)) {
        return reply.code(404).send({ error: "Not found" });
      }
      try {
        const bytes = await fs.readFile(filePath);
        return reply
          .header("content-type", "image/webp")
          .header("cache-control", "public, max-age=31536000, immutable")
          .header("cross-origin-resource-policy", "cross-origin")
          .send(bytes);
      } catch {
        return reply.code(404).send({ error: "Not found" });
      }
    });
  }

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
      await api.register(createFoodRequestsRoutes(foodsService, authenticate), {
        prefix: "/food-requests",
      });
      await api.register(
        createAdminFoodsRoutes(foodsService, authenticate, requireRole),
        { prefix: "/admin/foods" }
      );
      await api.register(
        createAdminFoodRequestsRoutes(foodsService, authenticate, requireRole),
        { prefix: "/admin/food-requests" }
      );
      await api.register(createPushRoutes(notificationsService, authenticate), {
        prefix: "/push",
      });
      await api.register(
        createNotificationsRoutes(notificationsService, authenticate),
        { prefix: "/notifications" }
      );
      await api.register(createMealsRoutes(mealsService, authenticate, requireRole), {
        prefix: "/meals",
      });
      await api.register(createDashboardRoutes(dashboardService, authenticate), {
        prefix: "/dashboard",
      });
      await api.register(createMetricsRoutes(metricsService, authenticate, requireRole), {
        prefix: "/metrics",
      });
      await api.register(createWorkoutsRoutes(workoutsService, authenticate, requireRole), {
        prefix: "/workouts",
      });
      await api.register(
        createAdminExercisesRoutes(workoutsService, authenticate, requireRole),
        { prefix: "/admin/exercises" }
      );
      await api.register(createPublicSettingsRoutes(settingsService), {
        prefix: "/settings",
      });
      await api.register(
        createAdminSettingsRoutes(settingsService, authenticate, requireRole),
        { prefix: "/admin/settings" }
      );
    },
    { prefix: "/api/v1" }
  );

  return { app, cache };
}
