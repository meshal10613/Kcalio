import type { FastifyReply, FastifyRequest } from "fastify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { Role } from "../../lib/nutrition";
import {
  errorResponseSchema,
  messageResponseSchema,
} from "../auth/auth.validation";
import { UsersController } from "./users.controller";
import type { UsersService } from "./users.service";
import {
  adminBadgesResponseSchema,
  adminMonitorStatsResponseSchema,
  adminUpdateStatusBodySchema,
  adminUpdateStatusResponseSchema,
  adminUserIdParamsSchema,
  adminUsersListResponseSchema,
  adminUsersQuerySchema,
  changePasswordBodySchema,
  changePasswordVoluntaryBodySchema,
  publicProfileParamsSchema,
  publicProfileResponseSchema,
  sessionIdParamsSchema,
  updateProfileBodySchema,
  userProfileResponseSchema,
  userSessionsListResponseSchema,
} from "./users.validation";

export function createUsersRoutes(
  usersService: UsersService,
  authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>,
  requireRole: (
    ...allowedRoles: Role[]
  ) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>
): FastifyPluginAsyncZod {
  const controller = new UsersController(usersService);
  const requireAdmin = requireRole(Role.ADMIN);

  return async (app) => {
    app.get(
      "/public/:username",
      {
        schema: {
          tags: ["Users"],
          summary: "Fetch public shareable user profile by username (non-admin only)",
          params: publicProfileParamsSchema,
          response: {
            200: publicProfileResponseSchema,
            404: errorResponseSchema,
          },
        },
      },
      controller.getPublicProfile
    );

    app.get(
      "/admin/monitor",
      {
        preHandler: [authenticate, requireAdmin],
        schema: {
          tags: ["Users"],
          summary: "Admin: system monitoring analytics",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          response: {
            200: adminMonitorStatsResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
          },
        },
      },
      controller.getAdminMonitorStats
    );

    app.get(
      "/admin/badges",
      {
        preHandler: [authenticate, requireAdmin],
        schema: {
          tags: ["Users"],
          summary: "Admin: list all milestone badges with earned user counts",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          response: {
            200: adminBadgesResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
          },
        },
      },
      controller.getAdminBadgesStats
    );

    app.get(
      "/",
      {
        preHandler: [authenticate, requireAdmin],
        schema: {
          tags: ["Users"],
          summary: "Admin: list registered users and active session counts (cursor paginated)",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          querystring: adminUsersQuerySchema,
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
        preHandler: [authenticate, requireAdmin],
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
      "/session",
      {
        preHandler: authenticate,
        schema: {
          tags: ["Users"],
          summary: "Fetch lightweight authenticated user session without streaks/badges",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          response: {
            200: userProfileResponseSchema,
            401: errorResponseSchema,
            404: errorResponseSchema,
          },
        },
      },
      controller.getSessionUser
    );

    app.get(
      "/sessions",
      {
        preHandler: authenticate,
        schema: {
          tags: ["Users"],
          summary: "List active sessions for the authenticated user",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          response: {
            200: userSessionsListResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      controller.listMySessions
    );

    app.delete(
      "/sessions/:id",
      {
        preHandler: authenticate,
        schema: {
          tags: ["Users"],
          summary: "Revoke one of the authenticated user's active sessions",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          params: sessionIdParamsSchema,
          response: {
            200: messageResponseSchema,
            401: errorResponseSchema,
            404: errorResponseSchema,
          },
        },
      },
      controller.revokeMySession
    );

    app.get(
      "/profile",
      {
        preHandler: authenticate,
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
        preHandler: authenticate,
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
        preHandler: authenticate,
        schema: {
          tags: ["Users"],
          summary: "Complete forced password update",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          body: changePasswordBodySchema,
          response: {
            200: messageResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
          },
        },
      },
      controller.changePasswordForced
    );

    app.post(
      "/change-password-voluntary",
      {
        preHandler: authenticate,
        schema: {
          tags: ["Users"],
          summary: "Voluntarily update account password and revoke prior sessions",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          body: changePasswordVoluntaryBodySchema,
          response: {
            200: messageResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
          },
        },
      },
      controller.changePasswordVoluntary
    );
  };
}
