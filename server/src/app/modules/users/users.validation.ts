import { z } from "zod";
import {
  Role,
  UserStatus,
  isValidBirthDate,
  isValidTimeZone,
} from "../../lib/nutrition";
import {
  activityLevelSchema,
  avatarIdSchema,
  dailyStreaksSchema,
  dietaryPreferenceSchema,
  fitnessGoalSchema,
  genderSchema,
  milestoneBadgeSchema,
  roleSchema,
  strongPasswordSchema,
  userProfileDtoSchema,
  userStatusSchema,
} from "../auth/auth.validation";
import { USERS_LIMITS } from "./users.constant";

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters.")
  .max(30, "Username cannot exceed 30 characters.")
  .regex(/^\S+$/, "Username cannot contain spaces.");

export const updateProfileBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(USERS_LIMITS.NAME_MIN, "Name must be at least 2 characters.")
    .max(USERS_LIMITS.NAME_MAX, "Name cannot exceed 80 characters."),
  username: usernameSchema.nullable().optional(),
  isProfilePublic: z.boolean().optional(),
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
    )
    .optional(),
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
  fitnessGoal: fitnessGoalSchema.optional(),
  targetWeight: z
    .union([
      z.coerce
        .number()
        .min(USERS_LIMITS.WEIGHT_MIN, "Target weight must be at least 20 kg.")
        .max(USERS_LIMITS.WEIGHT_MAX, "Target weight cannot exceed 400 kg."),
      z.null(),
    ])
    .optional(),
  activityLevel: activityLevelSchema.optional(),
  dietaryPreference: dietaryPreferenceSchema.optional(),
  autoCalculateCalories: z.boolean().optional(),
  timezone: z
    .string()
    .trim()
    .refine((val) => isValidTimeZone(val), "Invalid IANA timezone identifier.")
    .optional(),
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

export const adminUsersQuerySchema = z.object({
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  search: z.string().trim().max(120).optional(),
  status: z.nativeEnum(UserStatus).optional(),
  role: z.nativeEnum(Role).optional(),
});

export const adminUsersListResponseSchema = z.object({
  users: z.array(adminUserItemSchema),
  nextCursor: z.string().nullable().optional(),
});

export const adminUpdateStatusResponseSchema = z.object({
  message: z.string(),
  deletedSessions: z.number().int(),
  user: adminUserItemSchema,
});

export const publicProfileParamsSchema = z.object({
  username: z.string().trim().min(1).max(40),
});

export const publicProfileResponseSchema = z.object({
  profile: z.object({
    name: z.string(),
    username: z.string(),
    avatar: avatarIdSchema.nullable(),
    gender: genderSchema.nullable(),
    dailyCalorieGoal: z.number().int(),
    streaks: dailyStreaksSchema.nullable(),
    badges: z.array(milestoneBadgeSchema),
    stats: z.object({
      totalWorkoutsCompleted: z.number().int(),
      totalMealsLogged: z.number().int(),
      memberSince: z.string(),
    }),
  }),
});

export const adminMonitorStatsResponseSchema = z.object({
  overview: z.object({
    totalUsers: z.number().int(),
    activeUsers: z.number().int(),
    pendingUsers: z.number().int(),
    blockedUsers: z.number().int(),
    totalGlobalFoods: z.number().int(),
    pendingFoodRequests: z.number().int(),
    totalExercises: z.number().int(),
    totalMealsLoggedToday: z.number().int(),
    totalWorkoutsCompletedToday: z.number().int(),
  }),
  usersByStatus: z.array(
    z.object({
      status: z.string(),
      count: z.number().int(),
    })
  ),
  requestsByStatus: z.array(
    z.object({
      status: z.string(),
      count: z.number().int(),
    })
  ),
  dailyActivity: z.array(
    z.object({
      date: z.string(),
      label: z.string(),
      mealsLogged: z.number().int(),
      workoutsCompleted: z.number().int(),
    })
  ),
  topFoodCategories: z.array(
    z.object({
      category: z.string(),
      count: z.number().int(),
    })
  ),
});

export const sessionIdParamsSchema = z.object({
  id: z.string().uuid("Invalid session ID format."),
});

export const userSessionItemSchema = z.object({
  id: z.string(),
  userAgent: z.string().nullable(),
  createdAt: z.string(),
  expiresAt: z.string(),
  isCurrent: z.boolean(),
});

export const userSessionsListResponseSchema = z.object({
  sessions: z.array(userSessionItemSchema),
  maxSessions: z.number().int(),
});

export const adminBadgeStatItemSchema = z.object({
  key: z.string(),
  title: z.string(),
  description: z.string(),
  category: z.enum(["workout", "calorie", "perfect", "metrics"]),
  tier: z.enum(["bronze", "silver", "gold"]),
  userCount: z.number().int(),
});

export const adminBadgesResponseSchema = z.object({
  badges: z.array(adminBadgeStatItemSchema),
  totalUsers: z.number().int(),
});
