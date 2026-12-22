import type { FastifyReply, FastifyRequest } from "fastify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { errorResponseSchema } from "../auth/auth.schemas";
import {
  createFoodItemBodySchema,
  deleteFoodResponseSchema,
  foodIdParamsSchema,
  foodResponseSchema,
  foodsListResponseSchema,
} from "./foods.schemas";
import type { FoodsService } from "./foods.service";

export function createFoodsRoutes(
  foodsService: FoodsService,
  authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>
): FastifyPluginAsyncZod {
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
      async (request, reply) => {
        const foods = await foodsService.listFoods(request.authUser!.sub);
        return reply.code(200).send({ foods });
      }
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
      async (request, reply) => {
        const food = await foodsService.upsertFood(request.authUser!.sub, request.body);
        return reply.code(201).send({ food });
      }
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
      async (request, reply) => {
        const result = await foodsService.deleteFood(
          request.authUser!.sub,
          request.params.id
        );
        return reply.code(200).send(result);
      }
    );
  };
}
