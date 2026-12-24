import { z } from "zod";
import { isValidPhoneNumber } from "react-phone-number-input";
import { ALL_AVATAR_IDS } from "@/lib/avatars";

function isValidCalendarDate(dateString: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month, day, 12, 0, 0));
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month &&
    parsed.getUTCDate() === day
  );
}

function isValidBirthDate(dateString: string): boolean {
  if (!isValidCalendarDate(dateString)) return false;
  const [y, m, d] = dateString.split("-").map(Number);
  const parsed = new Date(Date.UTC(y!, m! - 1, d!, 12, 0, 0));
  const now = new Date();
  const minDate = new Date(Date.UTC(1900, 0, 1, 0, 0, 0));
  const todayUtcEnd = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59),
  );
  return parsed >= minDate && parsed <= todayUtcEnd;
}

export const RoleSchema = z.enum(["USER", "ADMIN"]);
export const UserStatusSchema = z.enum(["PENDING", "ACTIVE", "BLOCKED"]);
export const GenderSchema = z.enum(["MAN", "WOMAN"]);
export const AvatarIdSchema = z.enum(ALL_AVATAR_IDS);
export const MealPeriodSchema = z.enum([
  "MIDNIGHT_SNACK",
  "PRE_DAWN",
  "BREAKFAST",
  "MORNING_SNACK",
  "LUNCH",
  "AFTERNOON_SNACK",
  "DINNER",
  "SUPPER",
]);
export const CookingStyleSchema = z.enum([
  "LIGHT_JHOL",
  "STANDARD",
  "RICH_BHUNA",
]);
export const WorkoutSplitSchema = z.enum([
  "CHEST_DAY",
  "BACK_DAY",
  "LEG_DAY",
  "SHOULDER_DAY",
  "ARM_DAY",
  "CORE_ABS",
  "FULL_BODY",
  "CARDIO_HIIT",
  "PUSH",
  "PULL",
  "CUSTOM",
]);
export const WorkoutAnimationKeySchema = z.enum([
  "pushup",
  "press",
  "squat",
  "lunge",
  "pull",
  "curl",
  "plank",
  "cardio",
  "full_body",
]);
export const MetricRangeSchema = z.enum(["7d", "30d", "90d", "all"]);

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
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
    "Password must contain at least 1 special character.",
  );

export const registerSchema = z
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

export const verifyOtpSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Please enter the 6-digit OTP code."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(10, "Invalid or missing reset token."),
    password: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const changePasswordSchema = z
  .object({
    newPassword: strongPasswordSchema,
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const changePasswordVoluntarySchema = z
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

export const internationalPhoneSchema = z
  .string()
  .trim()
  .refine((val) => isValidPhoneNumber(val), {
    message: "Please enter a valid phone number with country code.",
  });

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(80, "Name cannot exceed 80 characters."),
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters.")
    .max(30, "Username cannot exceed 30 characters.")
    .regex(/^\S+$/, "Username cannot contain spaces.")
    .nullable()
    .optional(),
  isProfilePublic: z.boolean().optional(),
  timezone: z.string().trim().min(1).max(64).optional(),
  dailyCalorieGoal: z.coerce
    .number()
    .int("Daily calorie goal must be a whole number.")
    .min(800, "Daily calorie goal must be at least 800 kcal.")
    .max(8000, "Daily calorie goal cannot exceed 8,000 kcal."),
  phoneNumber: z
    .string()
    .trim()
    .max(24, "Phone number cannot exceed 24 characters.")
    .refine((val) => val === "" || isValidPhoneNumber(val), {
      message: "Please enter a valid phone number with country code.",
    })
    .or(z.literal(""))
    .nullable()
    .optional(),
  dateOfBirth: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date of birth must use YYYY-MM-DD format.")
    .refine(
      (val) => isValidBirthDate(val),
      "Date of birth must be a valid calendar date between 1900 and today.",
    )
    .or(z.literal(""))
    .nullable()
    .optional(),
  height: z
    .union([
      z.coerce
        .number()
        .min(50, "Height must be at least 50 cm.")
        .max(260, "Height cannot exceed 260 cm."),
      z.null(),
    ])
    .optional(),
  weight: z
    .union([
      z.coerce
        .number()
        .min(20, "Weight must be at least 20 kg.")
        .max(400, "Weight cannot exceed 400 kg."),
      z.null(),
    ])
    .optional(),
  gender: GenderSchema.nullable().optional(),
  avatar: AvatarIdSchema.nullable().optional(),
  fitnessGoal: z
    .enum([
      "LOSE_WEIGHT",
      "GAIN_WEIGHT",
      "GAIN_MUSCLE",
      "BODY_RECOMPOSITION",
      "MAINTAIN_WEIGHT",
      "IMPROVE_FITNESS",
    ])
    .optional(),
  targetWeight: z
    .union([
      z.coerce
        .number()
        .min(20, "Target weight must be at least 20 kg.")
        .max(400, "Target weight cannot exceed 400 kg."),
      z.null(),
    ])
    .optional(),
  activityLevel: z
    .enum(["SEDENTARY", "LIGHT", "MODERATE", "ACTIVE", "VERY_ACTIVE"])
    .optional(),
  dietaryPreference: z
    .enum([
      "BALANCED",
      "HIGH_PROTEIN",
      "LOW_CARB",
      "VEGETARIAN",
      "HALAL_TRADITIONAL",
    ])
    .optional(),
  preferredLanguage: z.enum(["en", "bn"]).optional(),
  themePreference: z.enum(["light", "dark", "system"]).optional(),
  autoCalculateCalories: z.boolean().optional(),
});

export const createMealSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.")
    .refine((val) => isValidCalendarDate(val), "Invalid calendar date.")
    .optional(),
  eatenAt: z.string().optional(),
  slot: MealPeriodSchema.optional(),
  period: MealPeriodSchema.optional(),
  foodItemId: z.string().uuid("Please select a food from the catalog."),
  grams: z.coerce
    .number()
    .min(1, "Portion must be at least 1g.")
    .max(5000, "Portion cannot exceed 5,000g."),
  cookingStyle: CookingStyleSchema.default("STANDARD"),
  notes: z.string().trim().max(300, "Notes cannot exceed 300 characters.").optional(),
});

export const updateMealSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.")
    .refine((val) => isValidCalendarDate(val), "Invalid calendar date.")
    .optional(),
  eatenAt: z.string().nullable().optional(),
  slot: MealPeriodSchema.optional(),
  period: MealPeriodSchema.optional(),
  foodItemId: z.string().uuid("Invalid food selection.").optional(),
  grams: z.coerce
    .number()
    .min(1, "Portion must be at least 1g.")
    .max(5000, "Portion cannot exceed 5,000g.")
    .optional(),
  cookingStyle: CookingStyleSchema.optional(),
  notes: z.string().trim().max(300, "Notes cannot exceed 300 characters.").optional(),
});

export const createFoodRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Food name is required.")
    .max(120, "Food name is too long."),
  category: z.string().trim().max(60).optional(),
  note: z.string().trim().max(300, "Note cannot exceed 300 characters.").optional(),
  suggestedKcalPer100g: z.coerce.number().min(0).max(1000).optional(),
});

export const upsertBodyMetricSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.")
    .refine((val) => isValidCalendarDate(val), "Invalid calendar date."),
  weight: z.coerce
    .number()
    .min(20, "Weight must be at least 20 kg.")
    .max(400, "Weight cannot exceed 400 kg."),
  height: z.coerce
    .number()
    .min(50, "Height must be at least 50 cm.")
    .max(260, "Height cannot exceed 260 cm."),
  notes: z.string().trim().max(300, "Notes cannot exceed 300 characters.").optional(),
});

export const createWorkoutExerciseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Exercise name must be at least 2 characters.")
    .max(100, "Exercise name cannot exceed 100 characters."),
  split: WorkoutSplitSchema,
  customSplitName: z.string().trim().max(60).optional(),
  targetMuscle: z
    .string()
    .trim()
    .min(2, "Target muscle must be specified.")
    .max(80, "Target muscle cannot exceed 80 characters."),
  defaultSets: z.coerce.number().int().min(1).max(30),
  defaultReps: z.coerce.number().int().min(1).max(500),
  kcalPerSet: z.coerce.number().min(1).max(250),
  animationKey: WorkoutAnimationKeySchema.default("full_body"),
});

export const createWorkoutLogSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.")
    .refine((val) => isValidCalendarDate(val), "Invalid calendar date."),
  split: WorkoutSplitSchema,
  customSplitName: z.string().trim().max(60).optional(),
  exerciseName: z.string().trim().min(2).max(100),
  targetMuscle: z.string().trim().min(2).max(80),
  sets: z.coerce.number().int().min(1).max(30),
  reps: z.coerce.number().int().min(1).max(500),
  kcalPerSet: z.coerce.number().min(1).max(250),
  animationKey: WorkoutAnimationKeySchema.default("full_body"),
  completed: z.boolean().optional(),
  notes: z.string().trim().max(300).optional(),
});
