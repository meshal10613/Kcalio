import type { FastifyReply, FastifyRequest } from "fastify";
import type {
  CreateMealBody,
  MealIdParams,
  MealsQuery,
  UpdateMealBody,
} from "./meals.interface";
import type { MealsService } from "./meals.service";

export class MealsController {
  constructor(private readonly mealsService: MealsService) {}

  listMeals = async (
    request: FastifyRequest<{ Querystring: MealsQuery }>,
    reply: FastifyReply
  ) => {
    const meals = await this.mealsService.listMeals(
      request.authUser!.sub,
      request.query
    );
    return reply.code(200).send({ meals });
  };

  createMeal = async (
    request: FastifyRequest<{ Body: CreateMealBody }>,
    reply: FastifyReply
  ) => {
    const meal = await this.mealsService.createMeal(
      request.authUser!.sub,
      request.body
    );
    return reply.code(201).send({ meal });
  };

  updateMeal = async (
    request: FastifyRequest<{ Params: MealIdParams; Body: UpdateMealBody }>,
    reply: FastifyReply
  ) => {
    const meal = await this.mealsService.updateMeal(
      request.authUser!.sub,
      request.params.id,
      request.body
    );
    return reply.code(200).send({ meal });
  };

  deleteMeal = async (
    request: FastifyRequest<{ Params: MealIdParams }>,
    reply: FastifyReply
  ) => {
    const result = await this.mealsService.deleteMeal(
      request.authUser!.sub,
      request.params.id
    );
    return reply.code(200).send(result);
  };
}
