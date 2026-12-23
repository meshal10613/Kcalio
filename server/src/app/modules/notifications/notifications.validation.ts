import { z } from "zod";

const ALLOWED_PUSH_HOST_PATTERNS = [
  /^fcm\.googleapis\.com$/i,
  /\.fcm\.googleapis\.com$/i,
  /^android\.googleapis\.com$/i,
  /^updates\.push\.services\.mozilla\.com$/i,
  /\.push\.services\.mozilla\.com$/i,
  /\.push\.apple\.com$/i,
  /\.notify\.windows\.com$/i,
  /\.push\.opera\.com$/i,
];

export function isAllowedPushEndpoint(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") {
      return false;
    }
    if (parsed.username || parsed.password) {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_PUSH_HOST_PATTERNS.some((pattern) => pattern.test(host));
  } catch {
    return false;
  }
}

export const pushSubscriptionBodySchema = z.object({
  endpoint: z
    .string()
    .trim()
    .url("Invalid push endpoint URL.")
    .refine(
      isAllowedPushEndpoint,
      "Push endpoint must use HTTPS on a recognized push service."
    ),
  keys: z.object({
    p256dh: z.string().trim().min(10, "Invalid p256dh key."),
    auth: z.string().trim().min(6, "Invalid auth key."),
  }),
});

export const deletePushSubscriptionBodySchema = z.object({
  endpoint: z.string().trim().url("Invalid push endpoint URL."),
});

export const pushPublicKeyResponseSchema = z.object({
  publicKey: z.string().nullable(),
});

export const pushSubscriptionResponseSchema = z.object({
  subscribed: z.literal(true),
  endpoint: z.string(),
});

export const deletePushSubscriptionResponseSchema = z.object({
  unsubscribed: z.literal(true),
});

export const notificationsQuerySchema = z.object({
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

export const notificationIdParamsSchema = z.object({
  id: z.string().uuid("Invalid notification ID format."),
});

export const notificationDtoSchema = z.object({
  id: z.string(),
  userId: z.string(),
  type: z.string(),
  title: z.string(),
  body: z.string(),
  url: z.string(),
  readAt: z.string().nullable(),
  createdAt: z.string(),
});

export const notificationsListResponseSchema = z.object({
  notifications: z.array(notificationDtoSchema),
  unreadCount: z.number().int(),
  nextCursor: z.string().nullable(),
});

export const notificationReadResponseSchema = z.object({
  notification: notificationDtoSchema,
});

export const notificationReadAllResponseSchema = z.object({
  updatedCount: z.number().int(),
});
