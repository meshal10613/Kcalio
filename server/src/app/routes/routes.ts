import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { CacheService } from "../lib/cache";
import type { Role } from "../lib/nutrition";
import { createAuthRoutes } from "../modules/auth/auth.route";
import type { AuthService } from "../modules/auth/auth.service";
import {
  createAdminCategoriesRoutes,
  createCategoriesRoutes,
} from "../modules/categories/categories.route";
import type { CategoriesService } from "../modules/categories/categories.service";
import { createDashboardRoutes } from "../modules/dashboard/dashboard.route";
import type { DashboardService } from "../modules/dashboard/dashboard.service";
import {
  createAdminFoodRequestsRoutes,
  createAdminFoodsRoutes,
  createFoodRequestsRoutes,
  createFoodsRoutes,
} from "../modules/foods/foods.route";
import type { FoodsService } from "../modules/foods/foods.service";
import { createHealthRoutes } from "../modules/health/health.route";
import { createMealsRoutes } from "../modules/meals/meals.route";
import type { MealsService } from "../modules/meals/meals.service";
import { createMetricsRoutes } from "../modules/metrics/metrics.route";
import type { MetricsService } from "../modules/metrics/metrics.service";
import {
  createNotificationsRoutes,
  createPushRoutes,
} from "../modules/notifications/notifications.route";
import type { NotificationsService } from "../modules/notifications/notifications.service";
import {
  createAdminSettingsRoutes,
  createPublicSettingsRoutes,
} from "../modules/settings/settings.route";
import type { SettingsService } from "../modules/settings/settings.service";
import { createUsersRoutes } from "../modules/users/users.route";
import type { UsersService } from "../modules/users/users.service";
import {
  createAdminExercisesRoutes,
  createWorkoutsRoutes,
} from "../modules/workouts/workouts.route";
import type { WorkoutsService } from "../modules/workouts/workouts.service";

export interface RegisterRoutesDeps {
  cache: CacheService;
  pingPostgres: () => Promise<{ ok: boolean; latencyMs: number }>;
  authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  requireRole: (
    ...allowedRoles: Role[]
  ) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  authService: AuthService;
  usersService: UsersService;
  categoriesService: CategoriesService;
  foodsService: FoodsService;
  notificationsService: NotificationsService;
  mealsService: MealsService;
  dashboardService: DashboardService;
  metricsService: MetricsService;
  workoutsService: WorkoutsService;
  settingsService: SettingsService;
}

export async function registerRoutes(
  app: FastifyInstance,
  deps: RegisterRoutesDeps
): Promise<void> {
  const {
    cache,
    pingPostgres,
    authenticate,
    requireRole,
    authService,
    usersService,
    categoriesService,
    foodsService,
    notificationsService,
    mealsService,
    dashboardService,
    metricsService,
    workoutsService,
    settingsService,
  } = deps;

  // Default root route
  app.get("/", async (_request, reply) => {
    return reply.code(200).send({
      service: "kcalio-server",
      status: "ok",
      apiPrefix: "/api/v1",
      health: "/api/v1/health",
    });
  });

  // Root-level health route
  await app.register(
    createHealthRoutes({
      pingPostgres,
      cache,
    })
  );

  // Versioned API routes (/api/v1/*)
  await app.register(
    async (api) => {
      await api.register(
        createHealthRoutes({
          pingPostgres,
          cache,
        })
      );
      await api.register(createAuthRoutes(authService), { prefix: "/auth" });
      await api.register(createUsersRoutes(usersService, authenticate, requireRole), {
        prefix: "/users",
      });
      await api.register(
        createCategoriesRoutes(categoriesService, authenticate),
        { prefix: "/categories" }
      );
      await api.register(
        createAdminCategoriesRoutes(categoriesService, authenticate, requireRole),
        { prefix: "/admin/categories" }
      );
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
}
