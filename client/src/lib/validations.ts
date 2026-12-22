import { z } from "zod";

export const RoleSchema = z.enum(["USER", "ADMIN"]);
export const MealPeriodSchema = z.enum([
  "MORNING",
  "MIDDAY",
  "AFTERNOON",
  "EVENING",
  "SNACK",
]);
export const CookingStyleSchema = z.enum([
  "LIGHT_JHOL",
  "STANDARD",
  "RICH_BHUNA",
]);

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

export const resetPasswordSchema = z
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

export const changePasswordSchema = z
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

export const changePasswordVoluntarySchema = z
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

export const updateProfileSchema = z.object({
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
    .url("Avatar URL must be a valid URL.")
    .or(z.literal(""))
    .nullable()
    .optional(),
});

export const createMealSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format."),
  period: MealPeriodSchema,
  foodName: z
    .string()
    .trim()
    .min(1, "Food name is required.")
    .max(120, "Food name is too long."),
  category: z.string().trim().max(60).optional(),
  grams: z.coerce
    .number()
    .min(1, "Portion must be at least 1g.")
    .max(5000, "Portion cannot exceed 5,000g."),
  kcalPer100g: z.coerce
    .number()
    .min(0, "kcal/100g cannot be negative.")
    .max(1000, "kcal/100g cannot exceed 1,000."),
  cookingStyle: CookingStyleSchema.default("STANDARD"),
  notes: z.string().trim().max(300, "Notes cannot exceed 300 characters.").optional(),
});

export const updateMealSchema = createMealSchema.partial();

export const createFoodItemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Food name is required.")
    .max(120, "Food name is too long."),
  category: z.string().trim().max(60).default("Home-Cooked Meals"),
  kcalPer100g: z.coerce
    .number()
    .min(0, "kcal/100g cannot be negative.")
    .max(1000, "kcal/100g cannot exceed 1,000."),
  proteinPer100g: z.coerce.number().min(0).max(100).default(0),
  carbsPer100g: z.coerce.number().min(0).max(100).default(0),
  fatPer100g: z.coerce.number().min(0).max(100).default(0),
  defaultCookingStyle: CookingStyleSchema.default("STANDARD"),
});
