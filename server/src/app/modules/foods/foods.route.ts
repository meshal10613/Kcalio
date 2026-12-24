import type { FastifyReply, FastifyRequest } from "fastify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { Role } from "../../lib/nutrition";
import { errorResponseSchema } from "../auth/auth.validation";
import { FoodsController } from "./foods.controller";
import type { FoodsService } from "./foods.service";
import {
  adminFoodRequestsQuerySchema,
  adminFoodsQuerySchema,
  approveFoodRequestResponseSchema,
  archiveFoodResponseSchema,
  foodIdParamsSchema,
  foodRequestResponseSchema,
  foodRequestsListResponseSchema,
  foodResponseSchema,
  foodsListResponseSchema,
  foodsQuerySchema,
  rejectFoodRequestBodySchema,
} from "./foods.validation";

type AuthHook = (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
type RequireRoleFn = (...allowedRoles: Role[]) => AuthHook;

export function createFoodsRoutes(
  foodsService: FoodsService,
  authenticate: AuthHook
): FastifyPluginAsyncZod {
  const controller = new FoodsController(foodsService);

  return async (app) => {
    app.addHook("preHandler", authenticate);

    app.get(
      "/",
      {
        schema: {
          tags: ["Foods"],
          summary: "Browse active global food catalog (paginated)",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          querystring: foodsQuerySchema,
          response: {
            200: foodsListResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      controller.listPublicFoods
    );
  };
}

export function createFoodRequestsRoutes(
  foodsService: FoodsService,
  authenticate: AuthHook
): FastifyPluginAsyncZod {
  const controller = new FoodsController(foodsService);

  return async (app) => {
    app.addHook("preHandler", authenticate);

    app.post(
      "/",
      {
        schema: {
          tags: ["Food Requests"],
          summary: "Submit a new food addition request (max 5 pending)",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          response: {
            201: foodRequestResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
            409: errorResponseSchema,
          },
        },
      },
      controller.createFoodRequest
    );

    app.get(
      "/mine",
      {
        schema: {
          tags: ["Food Requests"],
          summary: "List the current user's food requests",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          response: {
            200: foodRequestsListResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      controller.listMyFoodRequests
    );
  };
}

export function createAdminFoodsRoutes(
  foodsService: FoodsService,
  authenticate: AuthHook,
  requireRole: RequireRoleFn
): FastifyPluginAsyncZod {
  const controller = new FoodsController(foodsService);
  const requireAdmin = requireRole(Role.ADMIN);

  return async (app) => {
    app.addHook("preHandler", authenticate);
    app.addHook("preHandler", requireAdmin);

    app.get(
      "/",
      {
        schema: {
          tags: ["Admin Foods"],
          summary: "List global food catalog for administrators",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          querystring: adminFoodsQuerySchema,
          response: {
            200: foodsListResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
          },
        },
      },
      controller.listAdminFoods
    );

    app.post(
      "/",
      {
        schema: {
          tags: ["Admin Foods"],
          summary: "Create a global food item (multipart with required image)",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          response: {
            201: foodResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
            409: errorResponseSchema,
          },
        },
      },
      controller.createAdminFood
    );

    app.patch(
      "/:id",
      {
        schema: {
          tags: ["Admin Foods"],
          summary: "Update a global food item (multipart or JSON)",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          params: foodIdParamsSchema,
          response: {
            200: foodResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
            404: errorResponseSchema,
            409: errorResponseSchema,
          },
        },
      },
      controller.updateAdminFood
    );

    app.delete(
      "/:id",
      {
        schema: {
          tags: ["Admin Foods"],
          summary: "Archive a global food item (soft delete)",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          params: foodIdParamsSchema,
          response: {
            200: archiveFoodResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
            404: errorResponseSchema,
          },
        },
      },
      controller.archiveAdminFood
    );
  };
}

export function createAdminFoodRequestsRoutes(
  foodsService: FoodsService,
  authenticate: AuthHook,
  requireRole: RequireRoleFn
): FastifyPluginAsyncZod {
  const controller = new FoodsController(foodsService);
  const requireAdmin = requireRole(Role.ADMIN);

  return async (app) => {
    app.addHook("preHandler", authenticate);
    app.addHook("preHandler", requireAdmin);

    app.get(
      "/",
      {
        schema: {
          tags: ["Admin Food Requests"],
          summary: "List user food requests for review",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          querystring: adminFoodRequestsQuerySchema,
          response: {
            200: foodRequestsListResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
          },
        },
      },
      controller.listAdminFoodRequests
    );

    app.post(
      "/:id/approve",
      {
        schema: {
          tags: ["Admin Food Requests"],
          summary: "Approve a pending food request and publish to global catalog",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          params: foodIdParamsSchema,
          response: {
            200: approveFoodRequestResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
            404: errorResponseSchema,
            409: errorResponseSchema,
          },
        },
      },
      controller.approveFoodRequest
    );

    app.post(
      "/:id/reject",
      {
        schema: {
          tags: ["Admin Food Requests"],
          summary: "Reject a pending food request with a reason",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          params: foodIdParamsSchema,
          body: rejectFoodRequestBodySchema,
          response: {
            200: foodRequestResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
            404: errorResponseSchema,
            409: errorResponseSchema,
          },
        },
      },
      controller.rejectFoodRequest
    );
  };
}
