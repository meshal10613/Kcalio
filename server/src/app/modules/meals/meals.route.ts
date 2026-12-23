import type { FastifyReply, FastifyRequest } from "fastify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { MEAL_SLOTS, type Role } from "../../lib/nutrition";
import { errorResponseSchema } from "../auth/auth.validation";
import { MealsController } from "./meals.controller";
import type { MealsService } from "./meals.service";
import {
  createMealBodySchema,
  deleteMealResponseSchema,
  mealIdParamsSchema,
  mealResponseSchema,
  mealSlotsResponseSchema,
  mealsListResponseSchema,
  mealsQuerySchema,
  updateMealBodySchema,
} from "./meals.validation";

export function createMealsRoutes(
  mealsService: MealsService,
  authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>,
  requireRole: (...allowedRoles: Role[]) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>
): FastifyPluginAsyncZod {
  const controller = new MealsController(mealsService);
  const requireUser = requireRole("USER");

  return async (app) => {
    app.addHook("preHandler", authenticate);

    app.get(
      "/slots",
      {
        schema: {
          tags: ["Meals"],
          summary: "Get the canonical 8 daily 3-hour meal slots",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          response: {
            200: mealSlotsResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      async (_request, reply) => {
        return reply.code(200).send({ slots: [...MEAL_SLOTS] });
      }
    );

    app.get(
      "/",
      {
        preHandler: requireUser,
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
      controller.listMeals
    );

    app.post(
      "/",
      {
        preHandler: requireUser,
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
      controller.createMeal
    );

    app.patch(
      "/:id",
      {
        preHandler: requireUser,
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
      controller.updateMeal
    );

    app.delete(
      "/:id",
      {
        preHandler: requireUser,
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
      controller.deleteMeal
    );
  };
}
