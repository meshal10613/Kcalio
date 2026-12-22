import type { FastifyReply, FastifyRequest } from "fastify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { errorResponseSchema } from "../auth/auth.schemas";
import {
  createMealBodySchema,
  deleteMealResponseSchema,
  mealIdParamsSchema,
  mealResponseSchema,
  mealsListResponseSchema,
  mealsQuerySchema,
  updateMealBodySchema,
} from "./meals.schemas";
import type { MealsService } from "./meals.service";

export function createMealsRoutes(
  mealsService: MealsService,
  authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>
): FastifyPluginAsyncZod {
  return async (app) => {
    app.addHook("preHandler", authenticate);

    app.get(
      "/",
      {
        schema: {
          tags: ["Meals"],
          summary: "List meal logs for a date or date range",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          querystring: mealsQuerySchema,
          response: {
            200: mealsListResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const meals = await mealsService.listMeals(
          request.authUser!.sub,
          request.query
        );
        return reply.code(200).send({ meals });
      }
    );

    app.post(
      "/",
      {
        schema: {
          tags: ["Meals"],
          summary: "Log a new meal entry",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          body: createMealBodySchema,
          response: {
            201: mealResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const meal = await mealsService.createMeal(request.authUser!.sub, request.body);
        return reply.code(201).send({ meal });
      }
    );

    app.patch(
      "/:id",
      {
        schema: {
          tags: ["Meals"],
          summary: "Update a meal log entry",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          params: mealIdParamsSchema,
          body: updateMealBodySchema,
          response: {
            200: mealResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
            404: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const meal = await mealsService.updateMeal(
          request.authUser!.sub,
          request.params.id,
          request.body
        );
        return reply.code(200).send({ meal });
      }
    );

    app.delete(
      "/:id",
      {
        schema: {
          tags: ["Meals"],
          summary: "Delete a meal log entry",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          params: mealIdParamsSchema,
          response: {
            200: deleteMealResponseSchema,
            401: errorResponseSchema,
            404: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const result = await mealsService.deleteMeal(
          request.authUser!.sub,
          request.params.id
        );
        return reply.code(200).send(result);
      }
    );
  };
}
