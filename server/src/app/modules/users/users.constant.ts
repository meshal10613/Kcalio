export const USER_PUBLIC_SELECT = {
  id: true,
  name: true,
  username: true,
  email: true,
  role: true,
  status: true,
  isProfilePublic: true,
  phoneNumber: true,
  dateOfBirth: true,
  height: true,
  weight: true,
  gender: true,
  avatar: true,
  dailyCalorieGoal: true,
  fitnessGoal: true,
  targetWeight: true,
  activityLevel: true,
  dietaryPreference: true,
  preferredLanguage: true,
  themePreference: true,
  timezone: true,
  createdAt: true,
  updatedAt: true,
  account: {
    select: {
      mustChangePassword: true,
    },
  },
} as const;

export const USERS_LIMITS = {
  NAME_MIN: 2,
  NAME_MAX: 80,
  CALORIE_GOAL_MIN: 800,
  CALORIE_GOAL_MAX: 8000,
  PHONE_MAX: 24,
  HEIGHT_MIN: 50,
  HEIGHT_MAX: 260,
  WEIGHT_MIN: 20,
  WEIGHT_MAX: 400,
  PASSWORD_MIN: 8,
  PASSWORD_MAX: 128,
} as const;

export const USERS_MESSAGES = {
  USER_NOT_FOUND: "User not found.",
  CURRENT_PASSWORD_INCORRECT: "Current password is incorrect.",
  PASSWORD_UPDATED: "Password updated successfully.",
  PASSWORD_CHANGED: "Password changed successfully.",
  CANNOT_CHANGE_OWN_STATUS: "Administrators cannot change their own status.",
  STATUS_UPDATED: "User status updated and all active sessions deleted.",
  AVATAR_GENDER_MISMATCH:
    "Please choose a profile avatar that matches your selected gender.",
} as const;
