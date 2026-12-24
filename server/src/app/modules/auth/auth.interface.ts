import type { z } from "zod";
import type { Role } from "../../lib/nutrition";
import type {
  forgotPasswordBodySchema,
  loginBodySchema,
  otpRequestBodySchema,
  registerBodySchema,
  resetPasswordBodySchema,
  resetPasswordWithOtpBodySchema,
  userProfileDtoSchema,
  verifyOtpBodySchema,
} from "./auth.validation";

export type RegisterBody = z.infer<typeof registerBodySchema>;
export type VerifyOtpBody = z.infer<typeof verifyOtpBodySchema>;
export type LoginBody = z.infer<typeof loginBodySchema>;
export type ForgotPasswordBody = z.infer<typeof forgotPasswordBodySchema>;
export type ResetPasswordBody = z.infer<typeof resetPasswordBodySchema>;
export type OtpRequestBody = z.infer<typeof otpRequestBodySchema>;
export type ResetPasswordWithOtpBody = z.infer<typeof resetPasswordWithOtpBodySchema>;
export type UserProfileDTO = z.infer<typeof userProfileDtoSchema>;

export interface IssuedDualTokens {
  accessToken: string;
  refreshToken: string;
  accessMaxAge: number;
  refreshMaxAge: number;
}

export interface AuthSessionResult {
  user: UserProfileDTO;
  tokens: IssuedDualTokens;
}

export interface RegisterResult {
  message: string;
  requiresOtp: true;
  email: string;
  devPreviewOtp?: string;
}

export interface UserDtoSource {
  id: string;
  name: string;
  username?: string | null;
  email: string;
  role: string;
  status: string;
  isProfilePublic?: boolean;
  phoneNumber: string | null;
  dateOfBirth: Date | null;
  height: number | null;
  weight: number | null;
  gender: string | null;
  avatar?: string | null;
  dailyCalorieGoal: number;
  fitnessGoal?: string;
  targetWeight?: number | null;
  activityLevel?: string;
  dietaryPreference?: string;
  preferredLanguage?: string;
  themePreference?: string;
  timezone?: string;
  createdAt?: Date;
  updatedAt?: Date;
  account?: { mustChangePassword: boolean } | null;
}

export interface IssueTokenUserPayload {
  id: string;
  email: string;
  role: Role;
  name?: string;
  mustChangePassword?: boolean;
}
