import { baseApi } from "@/store/api/baseApi";
import { clearUser, setUser, updateUserFields } from "@/store/userSlice";
import type { UserProfile } from "@/types/user";

export interface LoginRequest {
  email: string;
  password: string;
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
  dailyCalorieGoal: number;
  avatarUrl?: string | null;
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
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
      invalidatesTags: ["UserProfile", "DashboardStats"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setUser(data.user));
        } catch {
          // Error handled in UI
        }
      },
    }),
  }),
});

export const {
  useLoginMutation,
  useLogoutMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useChangePasswordMutation,
  useChangePasswordVoluntaryMutation,
  useGetProfileQuery,
  useUpdateProfileMutation,
} = authApi;
