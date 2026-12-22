import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { env } from "../../config/env";
import {
  REFRESH_TOKEN_COOKIE,
  verifyAccessToken,
} from "../../lib/tokens";
import { extractAccessToken } from "../../plugins/auth";
import {
  applyDualAuthCookies,
  clearAllAuthCookies,
} from "../../plugins/security";
import {
  errorResponseSchema,
  forgotPasswordBodySchema,
  forgotPasswordResponseSchema,
  loginBodySchema,
  loginResponseSchema,
  logoutResponseSchema,
  messageResponseSchema,
  refreshQuerySchema,
  resetPasswordBodySchema,
} from "./auth.schemas";
import type { AuthService } from "./auth.service";

export function createAuthRoutes(authService: AuthService): FastifyPluginAsyncZod {
  return async (app) => {
    app.post(
      "/login",
      {
        config: {
          rateLimit: { max: 20, timeWindow: "1 minute" },
        },
        schema: {
          tags: ["Auth"],
          summary: "Sign in with email and password",
          body: loginBodySchema,
          response: {
            200: loginResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const { user, tokens } = await authService.login(
          request.body.email,
          request.body.password,
          request.headers["user-agent"]
        );

        applyDualAuthCookies(reply, tokens);
        return reply.code(200).send({
          authenticated: true,
          user,
        });
      }
    );

    app.post(
      "/refresh",
      {
        config: {
          rateLimit: { max: 40, timeWindow: "1 minute" },
        },
        schema: {
          tags: ["Auth"],
          summary: "Rotate refresh token and issue fresh dual JWT cookies",
          response: {
            200: loginResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const rawRefreshToken = request.cookies?.[REFRESH_TOKEN_COOKIE];
        try {
          const { user, tokens } = await authService.refresh(
            rawRefreshToken,
            request.headers["user-agent"]
          );
          applyDualAuthCookies(reply, tokens);
          return reply.code(200).send({
            authenticated: true,
            user,
          });
        } catch (err) {
          clearAllAuthCookies(reply);
          throw err;
        }
      }
    );

    app.get(
      "/refresh",
      {
        schema: {
          tags: ["Auth"],
          summary: "Silent browser redirect refresh using refresh_token cookie",
          querystring: refreshQuerySchema,
        },
      },
      async (request, reply) => {
        const rawRedirect = request.query.redirect || "/dashboard";
        const safeRedirect =
          rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")
            ? rawRedirect
            : "/dashboard";
        const clientBase = env.CLIENT_URL.replace(/\/+$/, "");

        try {
          const rawRefreshToken = request.cookies?.[REFRESH_TOKEN_COOKIE];
          const { user, tokens } = await authService.refresh(
            rawRefreshToken,
            request.headers["user-agent"]
          );
          applyDualAuthCookies(reply, tokens);
          const destination = user.mustChangePassword ? "/change-password" : safeRedirect;
          return reply.redirect(`${clientBase}${destination}`);
        } catch {
          clearAllAuthCookies(reply);
          return reply.redirect(`${clientBase}/login`);
        }
      }
    );

    app.post(
      "/logout",
      {
        schema: {
          tags: ["Auth"],
          summary: "Revoke refresh token and blacklist active access token in Redis",
          response: {
            200: logoutResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const rawRefreshToken = request.cookies?.[REFRESH_TOKEN_COOKIE];
        const rawAccessToken = extractAccessToken(request);
        const accessPayload = await verifyAccessToken(rawAccessToken);

        await authService.logout(rawRefreshToken, accessPayload);
        clearAllAuthCookies(reply);
        return reply.code(200).send({ success: true });
      }
    );

    app.post(
      "/forgot-password",
      {
        config: {
          rateLimit: { max: 10, timeWindow: "1 minute" },
        },
        schema: {
          tags: ["Auth"],
          summary: "Send password reset email (or dev preview link)",
          body: forgotPasswordBodySchema,
          response: {
            200: forgotPasswordResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const result = await authService.forgotPassword(request.body.email);
        return reply.code(200).send(result);
      }
    );

    app.post(
      "/reset-password",
      {
        config: {
          rateLimit: { max: 10, timeWindow: "1 minute" },
        },
        schema: {
          tags: ["Auth"],
          summary: "Reset user password using one-time token",
          body: resetPasswordBodySchema,
          response: {
            200: messageResponseSchema,
            400: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const result = await authService.resetPassword(
          request.body.token,
          request.body.password
        );
        return reply.code(200).send(result);
      }
    );
  };
}
