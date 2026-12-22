import { z } from "zod";
import { genderSchema, userProfileDtoSchema } from "../auth/auth.schemas";

const PRESET_AVATAR_REGEX = /^\/avatars\/(man|woman)-(0[1-9]|1\d|20)\.svg$/;

export const updateProfileBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(80, "Name cannot exceed 80 characters."),
  dailyCalorieGoal: z.coerce
    .number()
    .int("Daily calorie goal must be a whole number.")
    .min(800, "Daily calorie goal must be at least 800 kcal.")
    .max(8000, "Daily calorie goal cannot exceed 8,000 kcal."),
  avatarUrl: z
    .string()
    .trim()
    .regex(PRESET_AVATAR_REGEX, "Please choose one of the built-in profile avatars.")
    .or(z.literal(""))
    .nullable()
    .optional(),
  phoneNumber: z
    .string()
    .trim()
    .max(24, "Phone number cannot exceed 24 characters.")
    .or(z.literal(""))
    .nullable()
    .optional(),
  dateOfBirth: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date of birth must use YYYY-MM-DD format.")
    .or(z.literal(""))
    .nullable()
    .optional(),
  height: z.union([
    z.coerce
      .number()
      .min(50, "Height must be at least 50 cm.")
      .max(260, "Height cannot exceed 260 cm."),
    z.null(),
  ]).optional(),
  weight: z.union([
    z.coerce
      .number()
      .min(20, "Weight must be at least 20 kg.")
      .max(400, "Weight cannot exceed 400 kg."),
    z.null(),
  ]).optional(),
  gender: genderSchema.nullable().optional(),
});

export const changePasswordBodySchema = z
  .object({
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters long.")
      .max(128, "Password is too long."),
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const changePasswordVoluntaryBodySchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required."),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters long.")
      .max(128, "Password is too long."),
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must differ from your current password.",
    path: ["newPassword"],
  });

export const userProfileResponseSchema = z.object({
  user: userProfileDtoSchema,
});

export type UpdateProfileBody = z.infer<typeof updateProfileBodySchema>;
export type ChangePasswordBody = z.infer<typeof changePasswordBodySchema>;
export type ChangePasswordVoluntaryBody = z.infer<typeof changePasswordVoluntaryBodySchema>;
