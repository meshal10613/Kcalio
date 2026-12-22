import type { FastifyReply, FastifyRequest } from "fastify";
import type { CreateFoodItemBody, FoodIdParams } from "./foods.interface";
import type { FoodsService } from "./foods.service";

export class FoodsController {
  constructor(private readonly foodsService: FoodsService) {}

  listFoods = async (request: FastifyRequest, reply: FastifyReply) => {
    const foods = await this.foodsService.listFoods(request.authUser!.sub);
    return reply.code(200).send({ foods });
  };

  upsertFood = async (
    request: FastifyRequest<{ Body: CreateFoodItemBody }>,
    reply: FastifyReply
  ) => {
    const food = await this.foodsService.upsertFood(
      request.authUser!.sub,
      request.body
    );
    return reply.code(201).send({ food });
  };

  deleteFood = async (
    request: FastifyRequest<{ Params: FoodIdParams }>,
    reply: FastifyReply
  ) => {
    const result = await this.foodsService.deleteFood(
      request.authUser!.sub,
      request.params.id
    );
    return reply.code(200).send(result);
  };
}
