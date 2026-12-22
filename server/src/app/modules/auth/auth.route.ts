import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { AUTH_CONSTANTS } from "./auth.constant";
import { AuthController } from "./auth.controller";
import type { AuthService } from "./auth.service";
import {
  errorResponseSchema,
  forgotPasswordBodySchema,
  forgotPasswordResponseSchema,
  loginBodySchema,
  loginResponseSchema,
  logoutResponseSchema,
  messageResponseSchema,
  otpRequestBodySchema,
  otpResponseSchema,
  refreshQuerySchema,
  registerBodySchema,
  registerResponseSchema,
  resetPasswordBodySchema,
  resetPasswordWithOtpBodySchema,
  verifyOtpBodySchema,
} from "./auth.validation";

export function createAuthRoutes(authService: AuthService): FastifyPluginAsyncZod {
  const controller = new AuthController(authService);

  return async (app) => {
    app.post(
      "/register",
      {
        config: {
          rateLimit: AUTH_CONSTANTS.REGISTER_RATE_LIMIT,
        },
        schema: {
          tags: ["Auth"],
          summary: "Register a new pending user and send activation OTP via EJS email",
          body: registerBodySchema,
          response: {
            201: registerResponseSchema,
            400: errorResponseSchema,
            409: errorResponseSchema,
          },
        },
      },
      controller.register
    );

    app.post(
      "/verify-otp",
      {
        config: {
          rateLimit: AUTH_CONSTANTS.PASSWORD_RESET_RATE_LIMIT,
        },
        schema: {
          tags: ["Auth"],
          summary: "Verify 6-digit OTP to activate account and sign in (respecting max 3 sessions)",
          body: verifyOtpBodySchema,
          response: {
            200: loginResponseSchema,
            400: errorResponseSchema,
            403: errorResponseSchema,
            409: errorResponseSchema,
          },
        },
      },
      controller.verifyOtp
    );

    app.post(
      "/login",
      {
        config: {
          rateLimit: AUTH_CONSTANTS.LOGIN_RATE_LIMIT,
        },
        schema: {
          tags: ["Auth"],
          summary: "Sign in with email and password (checks PENDING/BLOCKED status and max 3 sessions)",
          body: loginBodySchema,
          response: {
            200: loginResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
            409: errorResponseSchema,
          },
        },
      },
      controller.login
    );

    app.post(
      "/refresh",
      {
        config: {
          rateLimit: AUTH_CONSTANTS.REFRESH_RATE_LIMIT,
        },
        schema: {
          tags: ["Auth"],
          summary: "Rotate Session refresh token and issue fresh dual JWT cookies",
          response: {
            200: loginResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
          },
        },
      },
      controller.refresh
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
      controller.redirectRefresh
    );

    app.post(
      "/logout",
      {
        schema: {
          tags: ["Auth"],
          summary: "Revoke Session token and blacklist active access token in Redis",
          response: {
            200: logoutResponseSchema,
          },
        },
      },
      controller.logout
    );

    app.post(
      "/forgot-password",
      {
        config: {
          rateLimit: AUTH_CONSTANTS.PASSWORD_RESET_RATE_LIMIT,
        },
        schema: {
          tags: ["Auth"],
          summary: "Send password reset EJS email (with backup OTP)",
          body: forgotPasswordBodySchema,
          response: {
            200: forgotPasswordResponseSchema,
          },
        },
      },
      controller.forgotPassword
    );

    app.post(
      "/send-otp",
      {
        config: {
          rateLimit: AUTH_CONSTANTS.PASSWORD_RESET_RATE_LIMIT,
        },
        schema: {
          tags: ["Auth"],
          summary: "Send 6-digit verification OTP via EJS template",
          body: otpRequestBodySchema,
          response: {
            200: otpResponseSchema,
            403: errorResponseSchema,
          },
        },
      },
      controller.requestOtp
    );

    app.post(
      "/reset-password",
      {
        config: {
          rateLimit: AUTH_CONSTANTS.PASSWORD_RESET_RATE_LIMIT,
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
      controller.resetPassword
    );

    app.post(
      "/reset-password-otp",
      {
        config: {
          rateLimit: AUTH_CONSTANTS.PASSWORD_RESET_RATE_LIMIT,
        },
        schema: {
          tags: ["Auth"],
          summary: "Reset user password using email + 6-digit OTP",
          body: resetPasswordWithOtpBodySchema,
          response: {
            200: messageResponseSchema,
            400: errorResponseSchema,
          },
        },
      },
      controller.resetPasswordWithOtp
    );
  };
}
