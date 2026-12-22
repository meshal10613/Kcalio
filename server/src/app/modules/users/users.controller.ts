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

  listUsersAdmin = async (_request: FastifyRequest, reply: FastifyReply) => {
    const users = await this.usersService.listUsersAdmin();
    return reply.code(200).send({ users });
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
}
