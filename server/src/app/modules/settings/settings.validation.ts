import { z } from "zod";

export const siteSettingsDtoSchema = z.object({
  id: z.string(),
  registrationEnabled: z.boolean(),
  loginEnabled: z.boolean(),
  maintenanceMode: z.boolean(),
  foodRequestsEnabled: z.boolean(),
  publicProfilesEnabled: z.boolean(),
  pushNotificationsEnabled: z.boolean(),
  defaultDailyCalorieGoal: z.number().int(),
  maxPendingFoodRequests: z.number().int(),
  announcementBanner: z.string().nullable(),
  updatedById: z.string().nullable(),
  updatedAt: z.string(),
});

export const siteSettingsResponseSchema = z.object({
  settings: siteSettingsDtoSchema,
});

export const publicSiteSettingsDtoSchema = z.object({
  registrationEnabled: z.boolean(),
  loginEnabled: z.boolean(),
  maintenanceMode: z.boolean(),
  foodRequestsEnabled: z.boolean(),
  publicProfilesEnabled: z.boolean(),
  pushNotificationsEnabled: z.boolean(),
  defaultDailyCalorieGoal: z.number().int(),
  maxPendingFoodRequests: z.number().int(),
  announcementBanner: z.string().nullable(),
});

export const publicSiteSettingsResponseSchema = z.object({
  settings: publicSiteSettingsDtoSchema,
});

export const updateSiteSettingsBodySchema = z
  .object({
    registrationEnabled: z.boolean().optional(),
    loginEnabled: z.boolean().optional(),
    maintenanceMode: z.boolean().optional(),
    foodRequestsEnabled: z.boolean().optional(),
    publicProfilesEnabled: z.boolean().optional(),
    pushNotificationsEnabled: z.boolean().optional(),
    defaultDailyCalorieGoal: z.number().int().min(800).max(10000).optional(),
    maxPendingFoodRequests: z.number().int().min(1).max(50).optional(),
    announcementBanner: z
      .string()
      .trim()
      .max(500)
      .nullable()
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one setting field must be provided",
  });

export type SiteSettingsDTO = z.infer<typeof siteSettingsDtoSchema>;
export type PublicSiteSettingsDTO = z.infer<typeof publicSiteSettingsDtoSchema>;
export type UpdateSiteSettingsBody = z.infer<typeof updateSiteSettingsBodySchema>;
