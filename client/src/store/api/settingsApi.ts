import { baseApi } from "@/store/api/baseApi";

export interface PublicSiteSettings {
  registrationEnabled: boolean;
  loginEnabled: boolean;
  maintenanceMode: boolean;
  foodRequestsEnabled: boolean;
  publicProfilesEnabled: boolean;
  pushNotificationsEnabled: boolean;
  defaultDailyCalorieGoal: number;
  maxPendingFoodRequests: number;
  announcementBanner: string | null;
}

export interface SiteSettings extends PublicSiteSettings {
  id: string;
  updatedById: string | null;
  updatedAt: string;
}

export type UpdateSiteSettingsRequest = Partial<PublicSiteSettings>;

export const settingsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPublicSiteSettings: builder.query<{ settings: PublicSiteSettings }, void>({
      query: () => "/settings/public",
      providesTags: ["SiteSettings"],
      keepUnusedDataFor: 300,
    }),
    getAdminSiteSettings: builder.query<{ settings: SiteSettings }, void>({
      query: () => "/admin/settings",
      providesTags: ["SiteSettings"],
    }),
    updateAdminSiteSettings: builder.mutation<
      { settings: SiteSettings },
      UpdateSiteSettingsRequest
    >({
      query: (body) => ({
        url: "/admin/settings",
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["SiteSettings"],
    }),
  }),
});

export const {
  useGetPublicSiteSettingsQuery,
  useGetAdminSiteSettingsQuery,
  useUpdateAdminSiteSettingsMutation,
} = settingsApi;
