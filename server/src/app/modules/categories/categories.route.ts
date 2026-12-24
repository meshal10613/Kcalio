import type { FastifyReply, FastifyRequest } from "fastify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { Role } from "../../lib/nutrition";
import { errorResponseSchema } from "../auth/auth.validation";
import { CategoriesController } from "./categories.controller";
import type { CategoriesService } from "./categories.service";
import {
  adminCategoriesQuerySchema,
  categoriesListResponseSchema,
  categoryIdParamsSchema,
  categoryResponseSchema,
  createCategoryBodySchema,
  updateCategoryBodySchema,
} from "./categories.validation";

type AuthHook = (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
type RequireRoleFn = (...allowedRoles: Role[]) => AuthHook;

export function createCategoriesRoutes(
  categoriesService: CategoriesService,
  authenticate: AuthHook
): FastifyPluginAsyncZod {
  const controller = new CategoriesController(categoriesService);

  return async (app) => {
    app.addHook("preHandler", authenticate);

    app.get(
      "/",
      {
        schema: {
          tags: ["Food Categories"],
          summary: "List active food showcase categories",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          response: {
            200: categoriesListResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      controller.listPublic
    );
  };
}

export function createAdminCategoriesRoutes(
  categoriesService: CategoriesService,
  authenticate: AuthHook,
  requireRole: RequireRoleFn
): FastifyPluginAsyncZod {
  const controller = new CategoriesController(categoriesService);
  const requireAdmin = requireRole(Role.ADMIN);

  return async (app) => {
    app.addHook("preHandler", authenticate);
    app.addHook("preHandler", requireAdmin);

    app.get(
      "/",
      {
        schema: {
          tags: ["Admin Food Categories"],
          summary: "List food categories for administrators",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          querystring: adminCategoriesQuerySchema,
          response: {
            200: categoriesListResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
          },
        },
      },
      controller.listAdmin
    );

    app.post(
      "/",
      {
        schema: {
          tags: ["Admin Food Categories"],
          summary: "Create a food category",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          body: createCategoryBodySchema,
          response: {
            201: categoryResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
            409: errorResponseSchema,
          },
        },
      },
      controller.create
    );

    app.patch(
      "/:id",
      {
        schema: {
          tags: ["Admin Food Categories"],
          summary: "Update a food category",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          params: categoryIdParamsSchema,
          body: updateCategoryBodySchema,
          response: {
            200: categoryResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
            404: errorResponseSchema,
            409: errorResponseSchema,
          },
        },
      },
      controller.update
    );

    app.delete(
      "/:id",
      {
        schema: {
          tags: ["Admin Food Categories"],
          summary: "Archive a food category",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          params: categoryIdParamsSchema,
          response: {
            200: categoryResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
            404: errorResponseSchema,
          },
        },
      },
      controller.archive
    );
  };
}
