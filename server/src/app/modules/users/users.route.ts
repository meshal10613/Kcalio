import type { FastifyReply, FastifyRequest } from "fastify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import type { Role } from "../../lib/nutrition";
import {
  errorResponseSchema,
  messageResponseSchema,
} from "../auth/auth.validation";
import { UsersController } from "./users.controller";
import type { UsersService } from "./users.service";
import {
  adminUpdateStatusBodySchema,
  adminUpdateStatusResponseSchema,
  adminUserIdParamsSchema,
  adminUsersListResponseSchema,
  changePasswordBodySchema,
  changePasswordVoluntaryBodySchema,
  updateProfileBodySchema,
  userProfileResponseSchema,
} from "./users.validation";

export function createUsersRoutes(
  usersService: UsersService,
  authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>,
  requireRole: (
    ...allowedRoles: Role[]
  ) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>
): FastifyPluginAsyncZod {
  const controller = new UsersController(usersService);
  const requireAdmin = requireRole("ADMIN");

  return async (app) => {
    app.addHook("preHandler", authenticate);

    app.get(
      "/",
      {
        preHandler: requireAdmin,
        schema: {
          tags: ["Users"],
          summary: "Admin: list all registered users and active session counts",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          response: {
            200: adminUsersListResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
          },
        },
      },
      controller.listUsersAdmin
    );

    app.patch(
      "/:id/status",
      {
        preHandler: requireAdmin,
        schema: {
          tags: ["Users"],
          summary: "Admin: update user status (PENDING, ACTIVE, BLOCKED) and delete all user sessions",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          params: adminUserIdParamsSchema,
          body: adminUpdateStatusBodySchema,
          response: {
            200: adminUpdateStatusResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
            404: errorResponseSchema,
          },
        },
      },
      controller.updateUserStatusAdmin
    );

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
      controller.getProfile
    );

    app.patch(
      "/profile",
      {
        schema: {
          tags: ["Users"],
          summary: "Update user profile, body metrics, and daily calorie goal",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          body: updateProfileBodySchema,
          response: {
            200: userProfileResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      controller.updateProfile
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
      controller.changePasswordForced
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
      controller.changePasswordVoluntary
    );
  };
}
