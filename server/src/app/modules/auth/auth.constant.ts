export const AUTH_CONSTANTS = {
  BCRYPT_SALT_ROUNDS: 12,
  MAX_ACTIVE_SESSIONS: 3,
  MAX_OTP_ATTEMPTS: 5,
  MAX_OTP_SENDS_PER_WINDOW: 5,
  OTP_COOLDOWN_SECONDS: 60,
  DUMMY_BCRYPT_HASH:
    "$2b$12$CwTycUXWue0Thq9StjUM0uJ8lN8a/fQ5Y7/s2K6pTQvQ5o0gW7L9m",
  RESET_TOKEN_EXPIRES_MS: 30 * 60 * 1000,
  OTP_EXPIRES_MS: 15 * 60 * 1000,
  REFRESH_GRACE_WINDOW_MS: 10_000,
  USER_AGENT_MAX_LENGTH: 500,
  LOGIN_RATE_LIMIT: { max: 15, timeWindow: "1 minute" },
  REGISTER_RATE_LIMIT: { max: 10, timeWindow: "1 minute" },
  REFRESH_RATE_LIMIT: { max: 40, timeWindow: "1 minute" },
  PASSWORD_RESET_RATE_LIMIT: { max: 5, timeWindow: "1 minute" },
} as const;

export const AUTH_CODES = {
  ACCOUNT_BLOCKED: "ACCOUNT_BLOCKED",
  OTP_REQUIRED: "OTP_REQUIRED",
  SESSION_LIMIT_REACHED: "SESSION_LIMIT_REACHED",
  EMAIL_ALREADY_EXISTS: "EMAIL_ALREADY_EXISTS",
  INVALID_OTP: "INVALID_OTP",
} as const;

export const AUTH_MESSAGES = {
  INVALID_CREDENTIALS: "Invalid email or password.",
  ACCOUNT_BLOCKED:
    "Your account has been blocked by an administrator and cannot log in.",
  OTP_REQUIRED:
    "Account verification required. Please enter the 6-digit OTP sent to your email.",
  SESSION_LIMIT_REACHED:
    "You already have 3 active sessions. Press Continue to sign out previous sessions and log in here, or Cancel.",
  EMAIL_ALREADY_EXISTS:
    "An account with this email already exists. Please sign in instead.",
  REGISTER_SUCCESS:
    "Registration successful. Please check your email for your 6-digit OTP code to activate your account.",
  MISSING_REFRESH_TOKEN: "Refresh token is missing.",
  INVALID_REFRESH_TOKEN: "Refresh token invalid or expired.",
  REVOKED_REFRESH_TOKEN: "Refresh token has been revoked.",
  FORGOT_PASSWORD_SENT:
    "If an account exists for this email, password reset instructions have been sent.",
  INVALID_RESET_TOKEN: "Reset token is invalid or has expired.",
  PASSWORD_RESET_SUCCESS: "Your password has been reset. You can now sign in.",
  OTP_SENT:
    "If an account exists for this email, a verification code has been sent.",
  INVALID_OTP: "Verification code is invalid or has expired.",
  TOO_MANY_OTP_ATTEMPTS:
    "Too many incorrect verification attempts. Please request a new OTP code.",
  OTP_RESEND_COOLDOWN:
    "Please wait before requesting another verification code.",
  TOO_MANY_OTP_SENDS:
    "Too many verification code requests. Please try again later.",
} as const;
