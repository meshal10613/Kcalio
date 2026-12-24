import type { FastifyReply, FastifyRequest } from "fastify";
import { applyDualAuthCookies } from "../../plugins/security";
import type {
  AdminUpdateStatusBody,
  AdminUserIdParams,
  ChangePasswordBody,
  ChangePasswordVoluntaryBody,
  UpdateProfileBody,
} from "./users.interface";
import type { UsersService } from "./users.service";

export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  getSessionUser = async (request: FastifyRequest, reply: FastifyReply) => {
    const user = await this.usersService.getSessionUser(request.authUser!.sub);
    return reply.code(200).send({ user });
  };

  getProfile = async (request: FastifyRequest, reply: FastifyReply) => {
    const user = await this.usersService.getProfile(request.authUser!.sub);
    return reply.code(200).send({ user });
  };

  updateProfile = async (
    request: FastifyRequest<{ Body: UpdateProfileBody }>,
    reply: FastifyReply
  ) => {
    const user = await this.usersService.updateProfile(
      request.authUser!.sub,
      request.body
    );
    return reply.code(200).send({ user });
  };

  changePasswordForced = async (
    request: FastifyRequest<{ Body: ChangePasswordBody }>,
    reply: FastifyReply
  ) => {
    const result = await this.usersService.changePasswordForced(
      request.authUser!.sub,
      request.body.newPassword,
      request.headers["user-agent"]
    );
    applyDualAuthCookies(reply, result.tokens);
    return reply.code(200).send({ message: result.message });
  };

  changePasswordVoluntary = async (
    request: FastifyRequest<{ Body: ChangePasswordVoluntaryBody }>,
    reply: FastifyReply
  ) => {
    const result = await this.usersService.changePasswordVoluntary(
      request.authUser!.sub,
      request.body.currentPassword,
      request.body.newPassword,
      request.headers["user-agent"]
    );
    applyDualAuthCookies(reply, result.tokens);
    return reply.code(200).send({ message: result.message });
  };

  listUsersAdmin = async (
    request: FastifyRequest<{ Querystring: { cursor?: string; limit?: number } }>,
    reply: FastifyReply
  ) => {
    const result = await this.usersService.listUsersAdmin(request.query);
    return reply.code(200).send(result);
  };

  updateUserStatusAdmin = async (
    request: FastifyRequest<{
      Params: AdminUserIdParams;
      Body: AdminUpdateStatusBody;
    }>,
    reply: FastifyReply
  ) => {
    const result = await this.usersService.updateUserStatusAdmin(
      request.authUser!.sub,
      request.params.id,
      request.body.status
    );
    return reply.code(200).send(result);
  };

  getPublicProfile = async (
    request: FastifyRequest<{ Params: { username: string } }>,
    reply: FastifyReply
  ) => {
    const result = await this.usersService.getPublicProfileByUsername(
      request.params.username
    );
    return reply.code(200).send(result);
  };

  getAdminMonitorStats = async (
    _request: FastifyRequest,
    reply: FastifyReply
  ) => {
    const result = await this.usersService.getAdminMonitorStats();
    return reply.code(200).send(result);
  };
}
