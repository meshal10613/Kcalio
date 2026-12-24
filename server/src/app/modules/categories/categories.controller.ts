import type { FastifyReply, FastifyRequest } from "fastify";
import type {
  CategoriesService,
  CreateCategoryBody,
  UpdateCategoryBody,
} from "./categories.service";

export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  listPublic = async (_request: FastifyRequest, reply: FastifyReply) => {
    const res = await this.categoriesService.listPublicCategories();
    return reply.code(200).send(res);
  };

  listAdmin = async (
    request: FastifyRequest<{ Querystring: { includeArchived?: string } }>,
    reply: FastifyReply
  ) => {
    const includeArchived = request.query.includeArchived === "true";
    const res = await this.categoriesService.listAdminCategories(includeArchived);
    return reply.code(200).send(res);
  };

  create = async (
    request: FastifyRequest<{ Body: CreateCategoryBody }>,
    reply: FastifyReply
  ) => {
    const category = await this.categoriesService.createCategory(request.body);
    return reply.code(201).send({ category });
  };

  update = async (
    request: FastifyRequest<{
      Params: { id: string };
      Body: UpdateCategoryBody;
    }>,
    reply: FastifyReply
  ) => {
    const category = await this.categoriesService.updateCategory(
      request.params.id,
      request.body
    );
    return reply.code(200).send({ category });
  };

  archive = async (
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ) => {
    const category = await this.categoriesService.archiveCategory(
      request.params.id
    );
    return reply.code(200).send({ category });
  };
}
