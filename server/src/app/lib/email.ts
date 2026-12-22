import { Resend } from "resend";
import { env } from "../config/env";

export async function sendPasswordResetEmail({
  to,
  name,
  resetUrl,
}: {
  to: string;
  name: string;
  resetUrl: string;
}): Promise<{ sent: boolean; devPreview?: string }> {
  const apiKey = env.RESEND_API_KEY;
  const isPlaceholderKey =
    !apiKey || apiKey === "re_xxxxxxxxx" || apiKey === "re_live_xxxxxxxxx";

  if (isPlaceholderKey) {
    if (env.NODE_ENV !== "production") {
      console.info(`[${env.APP_NAME}] Password reset link for ${to}: ${resetUrl}`);
      return { sent: true, devPreview: resetUrl };
    }
    throw new Error("RESEND_API_KEY is not configured.");
  }

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from: env.EMAIL_FROM,
    to,
    subject: `Reset your ${env.APP_NAME} password`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px 24px; color: #0f172a;">
        <h2 style="margin: 0 0 12px; font-size: 20px;">Reset your ${env.APP_NAME} password</h2>
        <p style="margin: 0 0 16px; line-height: 1.6; color: #475569;">
          Hi ${name || "there"}, we received a request to reset the password for your personal nutrition dashboard account.
        </p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-weight: 600;">
            Reset Password
          </a>
        </p>
        <p style="margin: 0 0 8px; font-size: 13px; color: #64748b;">
          This link expires in 30 minutes. If you didn't request this, you can safely ignore this email.
        </p>
      </div>
    `,
    text: `Hi ${name || "there"}, reset your ${env.APP_NAME} password using this link (valid for 30 minutes): ${resetUrl}`,
  });

  if (error) {
    throw new Error(error.message || "Failed to send password reset email.");
  }

  return { sent: true };
}
