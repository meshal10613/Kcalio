import { z } from "zod";
import { ALL_AVATAR_IDS } from "../../lib/avatars";
import {
  ActivityLevel,
  AppLanguage,
  DietaryPreference,
  FitnessGoal,
  Gender,
  Role,
  ThemePreference,
  UserStatus,
} from "../../lib/nutrition";

export const roleSchema = z.nativeEnum(Role);
export const userStatusSchema = z.nativeEnum(UserStatus);
export const genderSchema = z.nativeEnum(Gender);
export const avatarIdSchema = z.enum(ALL_AVATAR_IDS);
export const fitnessGoalSchema = z.nativeEnum(FitnessGoal);
export const activityLevelSchema = z.nativeEnum(ActivityLevel);
export const dietaryPreferenceSchema = z.nativeEnum(DietaryPreference);
export const languageSchema = z.nativeEnum(AppLanguage);
export const themePreferenceSchema = z.nativeEnum(ThemePreference);

export const personalizedRecommendationsSchema = z.object({
  recommendedCalories: z.number().int(),
  bmr: z.number().int().nullable(),
  tdee: z.number().int().nullable(),
  proteinGrams: z.number().int(),
  carbsGrams: z.number().int(),
  fatGrams: z.number().int(),
  dailyWaterGoalMl: z.number().int(),
  remainingWeightKg: z.number().nullable(),
  weightDirection: z.enum(["lose", "gain", "maintain"]),
  suggestedMealPlan: z.array(
    z.object({
      slot: z.string(),
      label: z.string(),
      targetKcal: z.number().int(),
      portionGrams: z.number().int(),
    })
  ),
  foodAlternatives: z.array(
    z.object({
      category: z.string(),
      primary: z.string(),
      alternative: z.string(),
    })
  ),
  guidanceKeys: z.array(z.string()),
});

export const errorResponseSchema = z.object({
  error: z.string(),
  code: z.string().optional(),
  requiresOtp: z.boolean().optional(),
  email: z.string().optional(),
  devPreviewOtp: z.string().optional(),
  sessionLimitReached: z.boolean().optional(),
  activeSessions: z.number().int().optional(),
  maxSessions: z.number().int().optional(),
});

export const messageResponseSchema = z.object({
  message: z.string(),
});

export const dailyStreaksSchema = z.object({
  workoutStreak: z.number().int(),
  calorieStreak: z.number().int(),
  perfectDayStreak: z.number().int(),
  todayStatus: z.object({
    date: z.string(),
    workoutCompleted: z.boolean(),
    calorieWithinGoal: z.boolean(),
    perfectDay: z.boolean(),
    totalPlannedWorkouts: z.number().int(),
    completedWorkouts: z.number().int(),
    totalIntakeKcal: z.number().int(),
    dailyCalorieGoal: z.number().int(),
  }),
});

export const milestoneBadgeSchema = z.object({
  key: z.string(),
  title: z.string(),
  description: z.string(),
  category: z.enum(["workout", "calorie", "perfect", "metrics"]),
  tier: z.enum(["bronze", "silver", "gold"]),
  earned: z.boolean(),
  earnedAt: z.string().nullable(),
});

export const userProfileDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  username: z.string().nullable().optional(),
  email: z.string().email(),
  role: roleSchema,
  status: userStatusSchema,
  isProfilePublic: z.boolean().optional(),
  phoneNumber: z.string().nullable(),
  dateOfBirth: z.string().nullable(),
  age: z.number().int().nullable(),
  height: z.number().nullable(),
  weight: z.number().nullable(),
  gender: genderSchema.nullable(),
  avatar: avatarIdSchema.nullable(),
  dailyCalorieGoal: z.number().int(),
  fitnessGoal: fitnessGoalSchema.optional(),
  targetWeight: z.number().nullable().optional(),
  activityLevel: activityLevelSchema.optional(),
  dietaryPreference: dietaryPreferenceSchema.optional(),
  preferredLanguage: languageSchema.optional(),
  themePreference: themePreferenceSchema.optional(),
  recommendations: personalizedRecommendationsSchema.optional(),
  timezone: z.string(),
  mustChangePassword: z.boolean(),
  needsOnboarding: z.boolean(),
  streaks: dailyStreaksSchema.nullable().optional(),
  badges: z.array(milestoneBadgeSchema).optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const strongPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters long.")
  .max(128, "Password is too long.")
  .regex(/[A-Z]/, "Password must contain at least 1 uppercase character.")
  .regex(/[a-z]/, "Password must contain at least 1 lowercase character.")
  .regex(/[0-9]/, "Password must contain at least 1 number.")
  .regex(
    /[^A-Za-z0-9\s]/,
    "Password must contain at least 1 special character."
  );

export const registerBodySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(80, "Name cannot exceed 80 characters."),
    email: z.string().trim().email("Please enter a valid email address."),
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const registerResponseSchema = z.object({
  message: z.string(),
  requiresOtp: z.literal(true),
  email: z.string().email(),
  devPreviewOtp: z.string().optional(),
});

export const verifyOtpBodySchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "OTP code must be 6 digits."),
  forceReplaceSessions: z.boolean().optional().default(false),
});

export const loginBodySchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
  forceReplaceSessions: z.boolean().optional().default(false),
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

export const otpRequestBodySchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

export const otpResponseSchema = z.object({
  message: z.string(),
  devPreviewOtp: z.string().optional(),
});

export const resetPasswordBodySchema = z
  .object({
    token: z.string().min(10, "Invalid or missing reset token."),
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const resetPasswordWithOtpBodySchema = z
  .object({
    email: z.string().trim().email("Please enter a valid email address."),
    otp: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "OTP code must be 6 digits."),
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });
