import type { FastifyReply, FastifyRequest } from "fastify";
import { env } from "../../config/env";
import { REFRESH_TOKEN_COOKIE, verifyAccessToken } from "../../lib/tokens";
import { extractAccessToken } from "../../plugins/auth";
import { applyDualAuthCookies, clearAllAuthCookies } from "../../plugins/security";
import type {
  ForgotPasswordBody,
  LoginBody,
  OtpRequestBody,
  RegisterBody,
  ResetPasswordBody,
  ResetPasswordWithOtpBody,
  VerifyOtpBody,
} from "./auth.interface";
import type { AuthService } from "./auth.service";

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (
    request: FastifyRequest<{ Body: RegisterBody }>,
    reply: FastifyReply
  ) => {
    const result = await this.authService.register(request.body);
    return reply.code(201).send(result);
  };

  verifyOtp = async (
    request: FastifyRequest<{ Body: VerifyOtpBody }>,
    reply: FastifyReply
  ) => {
    const { user, tokens } = await this.authService.verifyOtp(
      request.body.email,
      request.body.otp,
      request.headers["user-agent"],
      request.body.forceReplaceSessions
    );

    applyDualAuthCookies(reply, tokens);
    return reply.code(200).send({
      authenticated: true,
      user,
    });
  };

  login = async (
    request: FastifyRequest<{ Body: LoginBody }>,
    reply: FastifyReply
  ) => {
    const { user, tokens } = await this.authService.login(
      request.body.email,
      request.body.password,
      request.headers["user-agent"],
      request.body.forceReplaceSessions
    );

    applyDualAuthCookies(reply, tokens);
    return reply.code(200).send({
      authenticated: true,
      user,
    });
  };

  refresh = async (request: FastifyRequest, reply: FastifyReply) => {
    const rawRefreshToken = request.cookies?.[REFRESH_TOKEN_COOKIE];
    try {
      const { user, tokens } = await this.authService.refresh(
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
  };

  redirectRefresh = async (
    request: FastifyRequest<{ Querystring: { redirect?: string } }>,
    reply: FastifyReply
  ) => {
    const rawRedirect = request.query.redirect || "/dashboard";
    const safeRedirect =
      rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")
        ? rawRedirect
        : "/dashboard";
    const clientBase = env.CLIENT_URL.replace(/\/+$/, "");

    try {
      const rawRefreshToken = request.cookies?.[REFRESH_TOKEN_COOKIE];
      const { user, tokens } = await this.authService.refresh(
        rawRefreshToken,
        request.headers["user-agent"]
      );
      applyDualAuthCookies(reply, tokens);
      const destination = user.mustChangePassword
        ? "/change-password"
        : safeRedirect;
      return reply.redirect(`${clientBase}${destination}`);
    } catch {
      clearAllAuthCookies(reply);
      return reply.redirect(`${clientBase}/login`);
    }
  };

  logout = async (request: FastifyRequest, reply: FastifyReply) => {
    const rawRefreshToken = request.cookies?.[REFRESH_TOKEN_COOKIE];
    const rawAccessToken = extractAccessToken(request);
    const accessPayload = await verifyAccessToken(rawAccessToken);

    await this.authService.logout(rawRefreshToken, accessPayload);
    clearAllAuthCookies(reply);
    return reply.code(200).send({ success: true });
  };

  forgotPassword = async (
    request: FastifyRequest<{ Body: ForgotPasswordBody }>,
    reply: FastifyReply
  ) => {
    const result = await this.authService.forgotPassword(request.body.email);
    return reply.code(200).send(result);
  };

  requestOtp = async (
    request: FastifyRequest<{ Body: OtpRequestBody }>,
    reply: FastifyReply
  ) => {
    const result = await this.authService.requestOtp(request.body.email);
    return reply.code(200).send(result);
  };

  resetPassword = async (
    request: FastifyRequest<{ Body: ResetPasswordBody }>,
    reply: FastifyReply
  ) => {
    const result = await this.authService.resetPassword(
      request.body.token,
      request.body.password
    );
    return reply.code(200).send(result);
  };

  resetPasswordWithOtp = async (
    request: FastifyRequest<{ Body: ResetPasswordWithOtpBody }>,
    reply: FastifyReply
  ) => {
    const result = await this.authService.resetPasswordWithOtp(
      request.body.email,
      request.body.otp,
      request.body.password
    );
    return reply.code(200).send(result);
  };
}
