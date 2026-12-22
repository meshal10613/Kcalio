import type { FastifyReply, FastifyRequest } from "fastify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { applyDualAuthCookies } from "../../plugins/security";
import {
  errorResponseSchema,
  messageResponseSchema,
} from "../auth/auth.schemas";
import {
  changePasswordBodySchema,
  changePasswordVoluntaryBodySchema,
  updateProfileBodySchema,
  userProfileResponseSchema,
} from "./users.schemas";
import type { UsersService } from "./users.service";

export function createUsersRoutes(
  usersService: UsersService,
  authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>
): FastifyPluginAsyncZod {
  return async (app) => {
    app.addHook("preHandler", authenticate);

    app.get(
      "/profile",
      {
        schema: {
          tags: ["Users"],
          summary: "Fetch authenticated user profile",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          response: {
            200: userProfileResponseSchema,
            401: errorResponseSchema,
            404: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const user = await usersService.getProfile(request.authUser!.sub);
        return reply.code(200).send({ user });
      }
    );

    app.patch(
      "/profile",
      {
        schema: {
          tags: ["Users"],
          summary: "Update user display name, avatar URL, and daily calorie goal",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          body: updateProfileBodySchema,
          response: {
            200: userProfileResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const user = await usersService.updateProfile(
          request.authUser!.sub,
          request.body
        );
        return reply.code(200).send({ user });
      }
    );

    app.post(
      "/change-password",
      {
        schema: {
          tags: ["Users"],
          summary: "Complete forced password update",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          body: changePasswordBodySchema,
          response: {
            200: messageResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const result = await usersService.changePasswordForced(
          request.authUser!.sub,
          request.body.newPassword,
          request.headers["user-agent"]
        );
        applyDualAuthCookies(reply, result.tokens);
        return reply.code(200).send({ message: result.message });
      }
    );

    app.post(
      "/change-password-voluntary",
      {
        schema: {
          tags: ["Users"],
          summary: "Voluntarily update account password and revoke prior sessions",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          body: changePasswordVoluntaryBodySchema,
          response: {
            200: messageResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const result = await usersService.changePasswordVoluntary(
          request.authUser!.sub,
          request.body.currentPassword,
          request.body.newPassword,
          request.headers["user-agent"]
        );
        applyDualAuthCookies(reply, result.tokens);
        return reply.code(200).send({ message: result.message });
      }
    );
  };
}
