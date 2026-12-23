import type { FastifyReply, FastifyRequest } from "fastify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { errorResponseSchema } from "../auth/auth.validation";
import type { NotificationsService } from "./notifications.service";
import {
  deletePushSubscriptionBodySchema,
  deletePushSubscriptionResponseSchema,
  notificationIdParamsSchema,
  notificationReadAllResponseSchema,
  notificationReadResponseSchema,
  notificationsListResponseSchema,
  notificationsQuerySchema,
  pushPublicKeyResponseSchema,
  pushSubscriptionBodySchema,
  pushSubscriptionResponseSchema,
} from "./notifications.validation";

type AuthHook = (request: FastifyRequest, reply: FastifyReply) => Promise<void>;

export function createPushRoutes(
  notificationsService: NotificationsService,
  authenticate: AuthHook
): FastifyPluginAsyncZod {
  return async (app) => {
    app.addHook("preHandler", authenticate);

    app.get(
      "/public-key",
      {
        schema: {
          tags: ["Push"],
          summary: "Get VAPID public key for browser Web Push subscription",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          response: {
            200: pushPublicKeyResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      async (_request, reply) => {
        return reply.code(200).send(notificationsService.getPublicKey());
      }
    );

    app.post(
      "/subscriptions",
      {
        schema: {
          tags: ["Push"],
          summary: "Register or update a browser Web Push subscription",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          body: pushSubscriptionBodySchema,
          response: {
            201: pushSubscriptionResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const res = await notificationsService.upsertSubscription(
          request.authUser!.sub,
          request.body,
          request.headers["user-agent"]
        );
        return reply.code(201).send(res);
      }
    );

    app.delete(
      "/subscriptions",
      {
        schema: {
          tags: ["Push"],
          summary: "Remove a browser Web Push subscription (e.g. on logout)",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          body: deletePushSubscriptionBodySchema,
          response: {
            200: deletePushSubscriptionResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const res = await notificationsService.removeSubscription(
          request.authUser!.sub,
          request.body.endpoint
        );
        return reply.code(200).send(res);
      }
    );
  };
}

export function createNotificationsRoutes(
  notificationsService: NotificationsService,
  authenticate: AuthHook
): FastifyPluginAsyncZod {
  return async (app) => {
    app.addHook("preHandler", authenticate);

    app.get(
      "/",
      {
        schema: {
          tags: ["Notifications"],
          summary: "List user notifications (paginated) and unread count",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          querystring: notificationsQuerySchema,
          response: {
            200: notificationsListResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const res = await notificationsService.listNotifications(
          request.authUser!.sub,
          request.query
        );
        return reply.code(200).send(res);
      }
    );

    app.patch(
      "/:id/read",
      {
        schema: {
          tags: ["Notifications"],
          summary: "Mark a single notification as read",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          params: notificationIdParamsSchema,
          response: {
            200: notificationReadResponseSchema,
            401: errorResponseSchema,
            404: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const res = await notificationsService.markRead(
          request.authUser!.sub,
          request.params.id
        );
        return reply.code(200).send(res);
      }
    );

    app.post(
      "/read-all",
      {
        schema: {
          tags: ["Notifications"],
          summary: "Mark all unread notifications as read",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          response: {
            200: notificationReadAllResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const res = await notificationsService.markAllRead(
          request.authUser!.sub
        );
        return reply.code(200).send(res);
      }
    );
  };
}
