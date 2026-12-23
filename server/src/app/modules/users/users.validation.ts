import { z } from "zod";
import { isValidBirthDate } from "../../lib/nutrition";
import {
  avatarIdSchema,
  genderSchema,
  roleSchema,
  strongPasswordSchema,
  userProfileDtoSchema,
  userStatusSchema,
} from "../auth/auth.validation";
import { USERS_LIMITS } from "./users.constant";

export const updateProfileBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(USERS_LIMITS.NAME_MIN, "Name must be at least 2 characters.")
    .max(USERS_LIMITS.NAME_MAX, "Name cannot exceed 80 characters."),
  dailyCalorieGoal: z.coerce
    .number()
    .int("Daily calorie goal must be a whole number.")
    .min(
      USERS_LIMITS.CALORIE_GOAL_MIN,
      "Daily calorie goal must be at least 800 kcal."
    )
    .max(
      USERS_LIMITS.CALORIE_GOAL_MAX,
      "Daily calorie goal cannot exceed 8,000 kcal."
    ),
  phoneNumber: z
    .string()
    .trim()
    .max(USERS_LIMITS.PHONE_MAX, "Phone number cannot exceed 24 characters.")
    .or(z.literal(""))
    .nullable()
    .optional(),
  dateOfBirth: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date of birth must use YYYY-MM-DD format.")
    .refine(
      (val) => isValidBirthDate(val),
      "Date of birth must be a valid calendar date between 1900 and today."
    )
    .or(z.literal(""))
    .nullable()
    .optional(),
  height: z
    .union([
      z.coerce
        .number()
        .min(USERS_LIMITS.HEIGHT_MIN, "Height must be at least 50 cm.")
        .max(USERS_LIMITS.HEIGHT_MAX, "Height cannot exceed 260 cm."),
      z.null(),
    ])
    .optional(),
  weight: z
    .union([
      z.coerce
        .number()
        .min(USERS_LIMITS.WEIGHT_MIN, "Weight must be at least 20 kg.")
        .max(USERS_LIMITS.WEIGHT_MAX, "Weight cannot exceed 400 kg."),
      z.null(),
    ])
    .optional(),
  gender: genderSchema.nullable().optional(),
  avatar: avatarIdSchema.nullable().optional(),
});

export const changePasswordBodySchema = z
  .object({
    newPassword: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const changePasswordVoluntaryBodySchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required."),
    newPassword: strongPasswordSchema,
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

export const adminUserIdParamsSchema = z.object({
  id: z.string().uuid("Invalid user ID format."),
});

export const adminUpdateStatusBodySchema = z.object({
  status: userStatusSchema,
});

export const adminUserItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  role: roleSchema,
  status: userStatusSchema,
  phoneNumber: z.string().nullable(),
  dateOfBirth: z.string().nullable(),
  age: z.number().int().nullable(),
  height: z.number().nullable(),
  weight: z.number().nullable(),
  gender: genderSchema.nullable(),
  avatar: avatarIdSchema.nullable(),
  dailyCalorieGoal: z.number().int(),
  activeSessionCount: z.number().int(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const adminUsersListResponseSchema = z.object({
  users: z.array(adminUserItemSchema),
});

export const adminUpdateStatusResponseSchema = z.object({
  message: z.string(),
  deletedSessions: z.number().int(),
  user: adminUserItemSchema,
});
