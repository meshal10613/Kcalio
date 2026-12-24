import type { FastifyReply, FastifyRequest } from "fastify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import type { Role } from "../../lib/nutrition";
import { errorResponseSchema } from "../auth/auth.validation";
import type { SettingsService } from "./settings.service";
import {
  publicSiteSettingsResponseSchema,
  siteSettingsResponseSchema,
  updateSiteSettingsBodySchema,
} from "./settings.validation";

export function createPublicSettingsRoutes(
  settingsService: SettingsService
): FastifyPluginAsyncZod {
  return async (app) => {
    app.get(
      "/public",
      {
        schema: {
          tags: ["Settings"],
          summary: "Get public site-wide settings",
          response: {
            200: publicSiteSettingsResponseSchema,
          },
        },
      },
      async (_request, reply) => {
        const settings = await settingsService.getPublicSettings();
        return reply.send({ settings });
      }
    );
  };
}

export function createAdminSettingsRoutes(
  settingsService: SettingsService,
  authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>,
  requireRole: (
    ...allowedRoles: Role[]
  ) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>
): FastifyPluginAsyncZod {
  const requireAdmin = requireRole("ADMIN");

  return async (app) => {
    app.get(
      "/",
      {
        preHandler: [authenticate, requireAdmin],
        schema: {
          tags: ["Admin Settings"],
          summary: "Admin: get site-wide configuration settings",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          response: {
            200: siteSettingsResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
          },
        },
      },
      async (_request, reply) => {
        const settings = await settingsService.getSettings();
        return reply.send({ settings });
      }
    );

    app.patch(
      "/",
      {
        preHandler: [authenticate, requireAdmin],
        schema: {
          tags: ["Admin Settings"],
          summary: "Admin: update site-wide configuration settings",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          body: updateSiteSettingsBodySchema,
          response: {
            200: siteSettingsResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const settings = await settingsService.updateSettings(
          request.authUser!.sub,
          request.body
        );
        return reply.send({ settings });
      }
    );
  };
}
