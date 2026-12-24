import { CACHE_TTL, cacheKeys, type CacheService } from "../../lib/cache";
import type { PrismaClient } from "../../../generated/prisma/client";
import type {
  PublicSiteSettingsDTO,
  SiteSettingsDTO,
  UpdateSiteSettingsBody,
} from "./settings.validation";

export const DEFAULT_SITE_SETTINGS: SiteSettingsDTO = {
  id: "default",
  registrationEnabled: true,
  loginEnabled: true,
  maintenanceMode: false,
  foodRequestsEnabled: true,
  publicProfilesEnabled: true,
  pushNotificationsEnabled: true,
  defaultDailyCalorieGoal: 2000,
  maxPendingFoodRequests: 5,
  announcementBanner: null,
  updatedById: null,
  updatedAt: new Date(0).toISOString(),
};

function toDto(row: {
  id: string;
  registrationEnabled: boolean;
  loginEnabled: boolean;
  maintenanceMode: boolean;
  foodRequestsEnabled: boolean;
  publicProfilesEnabled: boolean;
  pushNotificationsEnabled: boolean;
  defaultDailyCalorieGoal: number;
  maxPendingFoodRequests: number;
  announcementBanner: string | null;
  updatedById: string | null;
  updatedAt: Date;
}): SiteSettingsDTO {
  return {
    id: row.id,
    registrationEnabled: row.registrationEnabled,
    loginEnabled: row.loginEnabled,
    maintenanceMode: row.maintenanceMode,
    foodRequestsEnabled: row.foodRequestsEnabled,
    publicProfilesEnabled: row.publicProfilesEnabled,
    pushNotificationsEnabled: row.pushNotificationsEnabled,
    defaultDailyCalorieGoal: row.defaultDailyCalorieGoal,
    maxPendingFoodRequests: row.maxPendingFoodRequests,
    announcementBanner: row.announcementBanner ?? null,
    updatedById: row.updatedById ?? null,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export class SettingsService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly cache: CacheService
  ) {}

  async getSettings(): Promise<SiteSettingsDTO> {
    const cached = await this.cache.get<SiteSettingsDTO>(cacheKeys.siteSettings());
    if (cached) {
      return cached;
    }

    const delegate = (this.prisma as unknown as {
      siteSettings?: PrismaClient["siteSettings"];
    }).siteSettings;

    if (!delegate) {
      return { ...DEFAULT_SITE_SETTINGS };
    }

    const row = await delegate.upsert({
      where: { id: "default" },
      create: { id: "default" },
      update: {},
    });

    const dto = toDto(row);
    await this.cache.set(
      cacheKeys.siteSettings(),
      dto,
      CACHE_TTL.SITE_SETTINGS_SECONDS
    );
    return dto;
  }

  async getPublicSettings(): Promise<PublicSiteSettingsDTO> {
    const s = await this.getSettings();
    return {
      registrationEnabled: s.registrationEnabled,
      loginEnabled: s.loginEnabled,
      maintenanceMode: s.maintenanceMode,
      foodRequestsEnabled: s.foodRequestsEnabled,
      publicProfilesEnabled: s.publicProfilesEnabled,
      pushNotificationsEnabled: s.pushNotificationsEnabled,
      defaultDailyCalorieGoal: s.defaultDailyCalorieGoal,
      maxPendingFoodRequests: s.maxPendingFoodRequests,
      announcementBanner: s.announcementBanner,
    };
  }

  async updateSettings(
    adminId: string,
    body: UpdateSiteSettingsBody
  ): Promise<SiteSettingsDTO> {
    const data = {
      ...(body.registrationEnabled !== undefined
        ? { registrationEnabled: body.registrationEnabled }
        : {}),
      ...(body.loginEnabled !== undefined
        ? { loginEnabled: body.loginEnabled }
        : {}),
      ...(body.maintenanceMode !== undefined
        ? { maintenanceMode: body.maintenanceMode }
        : {}),
      ...(body.foodRequestsEnabled !== undefined
        ? { foodRequestsEnabled: body.foodRequestsEnabled }
        : {}),
      ...(body.publicProfilesEnabled !== undefined
        ? { publicProfilesEnabled: body.publicProfilesEnabled }
        : {}),
      ...(body.pushNotificationsEnabled !== undefined
        ? { pushNotificationsEnabled: body.pushNotificationsEnabled }
        : {}),
      ...(body.defaultDailyCalorieGoal !== undefined
        ? { defaultDailyCalorieGoal: body.defaultDailyCalorieGoal }
        : {}),
      ...(body.maxPendingFoodRequests !== undefined
        ? { maxPendingFoodRequests: body.maxPendingFoodRequests }
        : {}),
      ...(body.announcementBanner !== undefined
        ? {
            announcementBanner:
              body.announcementBanner === null ||
              body.announcementBanner.trim() === ""
                ? null
                : body.announcementBanner.trim(),
          }
        : {}),
      updatedById: adminId,
    };

    const row = await this.prisma.siteSettings.upsert({
      where: { id: "default" },
      create: {
        id: "default",
        ...data,
      },
      update: data,
    });

    const dto = toDto(row);
    await this.cache.set(
      cacheKeys.siteSettings(),
      dto,
      CACHE_TTL.SITE_SETTINGS_SECONDS
    );
    return dto;
  }
}
