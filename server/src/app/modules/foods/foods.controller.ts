import type { FastifyReply, FastifyRequest } from "fastify";
import { BadRequestError } from "../../lib/errors";
import { parseMultipartOrJson } from "../../lib/multipart";
import type { FoodsService } from "./foods.service";
import {
  approveFoodRequestBodySchema,
  createFoodItemBodySchema,
  createFoodRequestBodySchema,
  updateFoodItemBodySchema,
} from "./foods.validation";
import type {
  AdminFoodRequestsQuery,
  AdminFoodsQuery,
  FoodsQuery,
  RejectFoodRequestBody,
} from "./foods.interface";

function formatZodIssue(issues: Array<{ message: string }>): string {
  return issues[0]?.message || "Invalid request payload.";
}

export class FoodsController {
  constructor(private readonly foodsService: FoodsService) {}

  listPublicFoods = async (
    request: FastifyRequest<{ Querystring: FoodsQuery }>,
    reply: FastifyReply
  ) => {
    const result = await this.foodsService.listPublicFoods(request.query);
    return reply.code(200).send(result);
  };

  listAdminFoods = async (
    request: FastifyRequest<{ Querystring: AdminFoodsQuery }>,
    reply: FastifyReply
  ) => {
    const result = await this.foodsService.listAdminFoods(request.query);
    return reply.code(200).send(result);
  };

  createAdminFood = async (request: FastifyRequest, reply: FastifyReply) => {
    const { fields, imageBuffer } = await parseMultipartOrJson(request);
    const parsed = createFoodItemBodySchema.safeParse(fields);
    if (!parsed.success) {
      throw new BadRequestError(formatZodIssue(parsed.error.issues));
    }
    const food = await this.foodsService.createAdminFood(
      request.authUser!.sub,
      parsed.data,
      imageBuffer
    );
    return reply.code(201).send({ food });
  };

  updateAdminFood = async (
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ) => {
    const { fields, imageBuffer } = await parseMultipartOrJson(request);
    const parsed = updateFoodItemBodySchema.safeParse(fields);
    if (!parsed.success) {
      throw new BadRequestError(formatZodIssue(parsed.error.issues));
    }
    const food = await this.foodsService.updateAdminFood(
      request.params.id,
      parsed.data,
      imageBuffer
    );
    return reply.code(200).send({ food });
  };

  archiveAdminFood = async (
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ) => {
    const result = await this.foodsService.archiveAdminFood(request.params.id);
    return reply.code(200).send(result);
  };

  createFoodRequest = async (request: FastifyRequest, reply: FastifyReply) => {
    const { fields, imageBuffer } = await parseMultipartOrJson(request);
    const parsed = createFoodRequestBodySchema.safeParse(fields);
    if (!parsed.success) {
      throw new BadRequestError(formatZodIssue(parsed.error.issues));
    }
    const created = await this.foodsService.createFoodRequest(
      request.authUser!.sub,
      parsed.data,
      imageBuffer
    );
    return reply.code(201).send({ request: created });
  };

  listMyFoodRequests = async (request: FastifyRequest, reply: FastifyReply) => {
    const requests = await this.foodsService.listMyFoodRequests(
      request.authUser!.sub
    );
    return reply.code(200).send({ requests });
  };

  listAdminFoodRequests = async (
    request: FastifyRequest<{ Querystring: AdminFoodRequestsQuery }>,
    reply: FastifyReply
  ) => {
    const result = await this.foodsService.listAdminFoodRequests(request.query);
    return reply.code(200).send(result);
  };

  approveFoodRequest = async (
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ) => {
    const { fields, imageBuffer } = await parseMultipartOrJson(request);
    const parsed = approveFoodRequestBodySchema.safeParse(fields);
    if (!parsed.success) {
      throw new BadRequestError(formatZodIssue(parsed.error.issues));
    }
    const result = await this.foodsService.approveFoodRequest(
      request.params.id,
      request.authUser!.sub,
      parsed.data,
      imageBuffer
    );
    return reply.code(200).send(result);
  };

  rejectFoodRequest = async (
    request: FastifyRequest<{
      Params: { id: string };
      Body: RejectFoodRequestBody;
    }>,
    reply: FastifyReply
  ) => {
    const rejected = await this.foodsService.rejectFoodRequest(
      request.params.id,
      request.authUser!.sub,
      request.body.rejectionReason
    );
    return reply.code(200).send({ request: rejected });
  };
}
