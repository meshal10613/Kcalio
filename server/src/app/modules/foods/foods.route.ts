import type { FastifyReply, FastifyRequest } from "fastify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { errorResponseSchema } from "../auth/auth.validation";
import { FoodsController } from "./foods.controller";
import type { FoodsService } from "./foods.service";
import {
  createFoodItemBodySchema,
  deleteFoodResponseSchema,
  foodIdParamsSchema,
  foodResponseSchema,
  foodsListResponseSchema,
} from "./foods.validation";

export function createFoodsRoutes(
  foodsService: FoodsService,
  authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>
): FastifyPluginAsyncZod {
  const controller = new FoodsController(foodsService);

  return async (app) => {
    app.addHook("preHandler", authenticate);

    app.get(
      "/",
      {
        schema: {
          tags: ["Foods"],
          summary: "List user food presets (cached in Redis)",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          response: {
            200: foodsListResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      controller.listFoods
    );

    app.post(
      "/",
      {
        schema: {
          tags: ["Foods"],
          summary: "Create or update a personal food preset",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          body: createFoodItemBodySchema,
          response: {
            201: foodResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      controller.upsertFood
    );

    app.delete(
      "/:id",
      {
        schema: {
          tags: ["Foods"],
          summary: "Delete a saved food preset",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          params: foodIdParamsSchema,
          response: {
            200: deleteFoodResponseSchema,
            401: errorResponseSchema,
            404: errorResponseSchema,
          },
        },
      },
      controller.deleteFood
    );
  };
}
