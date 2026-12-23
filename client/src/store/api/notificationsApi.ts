import { baseApi } from "@/store/api/baseApi";

export interface NotificationDTO {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  url: string;
  readAt: string | null;
  createdAt: string;
}

export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getNotifications: builder.query<
      {
        notifications: NotificationDTO[];
        unreadCount: number;
        nextCursor: string | null;
      },
      { cursor?: string; limit?: number } | void
    >({
      query: (params) => {
        const qs = new URLSearchParams();
        if (params?.cursor) qs.set("cursor", params.cursor);
        if (params?.limit) qs.set("limit", String(params.limit));
        const str = qs.toString();
        return `/notifications${str ? `?${str}` : ""}`;
      },
      providesTags: ["Notifications"],
    }),

    markNotificationRead: builder.mutation<
      { notification: NotificationDTO },
      string
    >({
      query: (id) => ({
        url: `/notifications/${id}/read`,
        method: "PATCH",
      }),
      invalidatesTags: ["Notifications"],
    }),

    markAllNotificationsRead: builder.mutation<
      { updatedCount: number },
      void
    >({
      query: () => ({
        url: "/notifications/read-all",
        method: "POST",
      }),
      invalidatesTags: ["Notifications"],
    }),

    getPushPublicKey: builder.query<{ publicKey: string | null }, void>({
      query: () => "/push/public-key",
    }),

    registerPushSubscription: builder.mutation<
      { subscribed: true; endpoint: string },
      { endpoint: string; keys: { p256dh: string; auth: string } }
    >({
      query: (body) => ({
        url: "/push/subscriptions",
        method: "POST",
        body,
      }),
    }),

    deletePushSubscription: builder.mutation<
      { unsubscribed: true },
      { endpoint: string }
    >({
      query: (body) => ({
        url: "/push/subscriptions",
        method: "DELETE",
        body,
      }),
    }),
  }),
});

export const {
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useGetPushPublicKeyQuery,
  useRegisterPushSubscriptionMutation,
  useDeletePushSubscriptionMutation,
} = notificationsApi;
