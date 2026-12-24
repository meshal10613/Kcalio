import { baseApi } from "@/store/api/baseApi";
import { clearUser, setUser, updateUserFields } from "@/store/userSlice";
import type {
  ActivityLevel,
  DietaryPreference,
  FitnessGoal,
  Gender,
  Role,
  UserStatus,
} from "@/types/enum";
import type {
  AdminMonitorStats,
  AdminUserSummary,
  UserProfile,
} from "@/types/user";

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface RegisterResponse {
  message: string;
  requiresOtp: true;
  email: string;
  devPreviewOtp?: string;
}

export interface VerifyOtpRequest {
  email: string;
  otp: string;
  forceReplaceSessions?: boolean;
}

export interface SendOtpRequest {
  email: string;
}

export interface SendOtpResponse {
  message: string;
  devPreviewOtp?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  forceReplaceSessions?: boolean;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ForgotPasswordResponse {
  message: string;
  devPreviewUrl?: string;
}

export interface ResetPasswordRequest {
  token: string;
  password: string;
  confirmPassword: string;
}

export interface ChangePasswordRequest {
  newPassword: string;
  confirmPassword: string;
}

export interface ChangePasswordVoluntaryRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface UpdateProfileRequest {
  name: string;
  username?: string | null;
  isProfilePublic?: boolean;
  timezone?: string;
  dailyCalorieGoal?: number | null;
  phoneNumber?: string | null;
  dateOfBirth?: string | null;
  height?: number | null;
  weight?: number | null;
  gender?: Gender | null;
  avatar?: string | null;
  fitnessGoal?: FitnessGoal;
  targetWeight?: number | null;
  activityLevel?: ActivityLevel;
  dietaryPreference?: DietaryPreference;
  autoCalculateCalories?: boolean;
}

export interface AdminUpdateStatusRequest {
  userId: string;
  status: UserStatus;
}

export interface AdminUpdateStatusResponse {
  message: string;
  deletedSessions: number;
  user: AdminUserSummary;
}

export interface ApiAuthErrorData {
  error?: string;
  code?: string;
  requiresOtp?: boolean;
  email?: string;
  devPreviewOtp?: string;
  sessionLimitReached?: boolean;
  activeSessions?: number;
  maxSessions?: number;
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    register: builder.mutation<RegisterResponse, RegisterRequest>({
      query: (body) => ({
        url: "/auth/register",
        method: "POST",
        body,
      }),
    }),

    verifyOtp: builder.mutation<
      { authenticated: boolean; user: UserProfile },
      VerifyOtpRequest
    >({
      query: (body) => ({
        url: "/auth/verify-otp",
        method: "POST",
        body,
      }),
      invalidatesTags: ["UserProfile", "DashboardStats", "Meals", "Foods"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setUser(data.user));
        } catch {
          // Handled in UI
        }
      },
    }),

    sendOtp: builder.mutation<SendOtpResponse, SendOtpRequest>({
      query: (body) => ({
        url: "/auth/send-otp",
        method: "POST",
        body,
      }),
    }),

    login: builder.mutation<
      { authenticated: boolean; user: UserProfile },
      LoginRequest
    >({
      query: (credentials) => ({
        url: "/auth/login",
        method: "POST",
        body: credentials,
      }),
      invalidatesTags: ["UserProfile", "DashboardStats", "Meals", "Foods"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setUser(data.user));
        } catch {
          // Handled in UI
        }
      },
    }),

    logout: builder.mutation<{ success: boolean }, void>({
      query: () => ({
        url: "/auth/logout",
        method: "POST",
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } finally {
          dispatch(clearUser());
          dispatch(baseApi.util.resetApiState());
        }
      },
    }),

    forgotPassword: builder.mutation<
      ForgotPasswordResponse,
      ForgotPasswordRequest
    >({
      query: (body) => ({
        url: "/auth/forgot-password",
        method: "POST",
        body,
      }),
    }),

    resetPassword: builder.mutation<{ message: string }, ResetPasswordRequest>({
      query: (body) => ({
        url: "/auth/reset-password",
        method: "POST",
        body,
      }),
    }),

    changePassword: builder.mutation<{ message: string }, ChangePasswordRequest>({
      query: (body) => ({
        url: "/users/change-password",
        method: "POST",
        body,
      }),
      invalidatesTags: ["UserProfile"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(updateUserFields({ mustChangePassword: false }));
        } catch {
          // Error handled in UI
        }
      },
    }),

    changePasswordVoluntary: builder.mutation<
      { message: string },
      ChangePasswordVoluntaryRequest
    >({
      query: (body) => ({
        url: "/users/change-password-voluntary",
        method: "POST",
        body,
      }),
      invalidatesTags: ["UserProfile"],
    }),

    getProfile: builder.query<{ user: UserProfile }, void>({
      query: () => "/users/profile",
      providesTags: ["UserProfile"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setUser(data.user));
        } catch {
          // Handled by baseQueryWithReauth
        }
      },
    }),

    updateProfile: builder.mutation<{ user: UserProfile }, UpdateProfileRequest>({
      query: (body) => ({
        url: "/users/profile",
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["UserProfile", "DashboardStats", "AdminUsers"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setUser(data.user));
        } catch {
          // Error handled in UI
        }
      },
    }),

    getAdminUsers: builder.query<
      { users: AdminUserSummary[]; nextCursor: string | null },
      {
        cursor?: string;
        limit?: number;
        search?: string;
        status?: UserStatus;
        role?: Role;
      } | void
    >({
      query: (params) => {
        const qs = new URLSearchParams();
        if (params?.cursor) qs.set("cursor", params.cursor);
        if (params?.limit) qs.set("limit", String(params.limit));
        if (params?.search) qs.set("search", params.search);
        if (params?.status) qs.set("status", params.status);
        if (params?.role) qs.set("role", params.role);
        const queryStr = qs.toString();
        return `/users${queryStr ? `?${queryStr}` : ""}`;
      },
      providesTags: ["AdminUsers"],
    }),

    getAdminMonitorStats: builder.query<AdminMonitorStats, void>({
      query: () => "/users/admin/monitor",
      providesTags: ["AdminMonitor"],
    }),

    getAdminBadges: builder.query<
      {
        badges: Array<{
          key: string;
          title: string;
          description: string;
          category: "workout" | "calorie" | "perfect" | "metrics";
          tier: "bronze" | "silver" | "gold";
          userCount: number;
        }>;
        totalUsers: number;
      },
      void
    >({
      query: () => "/users/admin/badges",
      providesTags: ["AdminMonitor"],
    }),

    getMySessions: builder.query<
      {
        sessions: Array<{
          id: string;
          userAgent: string | null;
          createdAt: string;
          expiresAt: string;
          isCurrent: boolean;
        }>;
        maxSessions: number;
      },
      void
    >({
      query: () => "/users/sessions",
      providesTags: ["UserProfile"],
    }),

    revokeMySession: builder.mutation<{ message: string }, string>({
      query: (sessionId) => ({
        url: `/users/sessions/${sessionId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["UserProfile"],
    }),

    updateUserStatus: builder.mutation<
      AdminUpdateStatusResponse,
      AdminUpdateStatusRequest
    >({
      query: ({ userId, status }) => ({
        url: `/users/${userId}/status`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: ["AdminUsers"],
    }),
  }),
});

export const {
  useRegisterMutation,
  useVerifyOtpMutation,
  useSendOtpMutation,
  useLoginMutation,
  useLogoutMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useChangePasswordMutation,
  useChangePasswordVoluntaryMutation,
  useGetProfileQuery,
  useUpdateProfileMutation,
  useGetAdminUsersQuery,
  useLazyGetAdminUsersQuery,
  useGetAdminMonitorStatsQuery,
  useGetAdminBadgesQuery,
  useGetMySessionsQuery,
  useRevokeMySessionMutation,
  useUpdateUserStatusMutation,
} = authApi;
