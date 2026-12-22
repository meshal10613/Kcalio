import { z } from "zod";

export const roleSchema = z.enum(["USER", "ADMIN"]);
export const genderSchema = z.enum(["MAN", "WOMAN"]);

export const errorResponseSchema = z.object({
  error: z.string(),
  code: z.string().optional(),
});

export const messageResponseSchema = z.object({
  message: z.string(),
});

export const userProfileDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  role: roleSchema,
  avatarUrl: z.string().nullable(),
  phoneNumber: z.string().nullable(),
  dateOfBirth: z.string().nullable(),
  age: z.number().int().nullable(),
  height: z.number().nullable(),
  weight: z.number().nullable(),
  gender: genderSchema.nullable(),
  dailyCalorieGoal: z.number().int(),
  mustChangePassword: z.boolean(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const loginBodySchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const loginResponseSchema = z.object({
  authenticated: z.literal(true),
  user: userProfileDtoSchema,
});

export const refreshQuerySchema = z.object({
  redirect: z.string().optional(),
});

export const logoutResponseSchema = z.object({
  success: z.literal(true),
});

export const forgotPasswordBodySchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

export const forgotPasswordResponseSchema = z.object({
  message: z.string(),
  devPreviewUrl: z.string().optional(),
});

export const resetPasswordBodySchema = z
  .object({
    token: z.string().min(10, "Invalid or missing reset token."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters long.")
      .max(128, "Password is too long."),
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type LoginBody = z.infer<typeof loginBodySchema>;
export type ForgotPasswordBody = z.infer<typeof forgotPasswordBodySchema>;
export type ResetPasswordBody = z.infer<typeof resetPasswordBodySchema>;
export type UserProfileDTO = z.infer<typeof userProfileDtoSchema>;
