"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, BellOff, BellRing, CheckCheck, Info } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { QueryErrorState } from "@/components/ui/query-error-state";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useAppDispatch } from "@/store";
import { baseApi } from "@/store/api/baseApi";
import {
  useGetNotificationsQuery,
  useGetPushPublicKeyQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useRegisterPushSubscriptionMutation,
  type NotificationDTO,
} from "@/store/api/notificationsApi";

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function isIosBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)
  );
}

export async function unsubscribeCurrentPushDevice(
  deleteFn: (body: { endpoint: string }) => { unwrap: () => Promise<unknown> }
): Promise<void> {
  if (
    typeof window === "undefined" ||
    !("serviceWorker" in navigator) ||
    !("PushManager" in window)
  ) {
    return;
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration("/sw.js");
    const subscription = await registration?.pushManager.getSubscription();
    if (!subscription) return;

    await deleteFn({ endpoint: subscription.endpoint })
      .unwrap()
      .catch(() => undefined);
    await subscription.unsubscribe().catch(() => undefined);
  } catch {
    // Ignore errors during logout cleanup
  }
}

export function NotificationsBell() {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const { data, isError, refetch } = useGetNotificationsQuery({ limit: 20 });
  const { data: keyData } = useGetPushPublicKeyQuery();
  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead, { isLoading: isMarkingAll }] =
    useMarkAllNotificationsReadMutation();
  const [registerSub, { isLoading: isSubscribing }] =
    useRegisterPushSubscriptionMutation();

  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(() => {
    if (
      typeof window === "undefined" ||
      !("Notification" in window) ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    ) {
      return "unsupported";
    }
    return Notification.permission;
  });

  const [showIosHint] = useState(() => isIosBrowser() && !isStandaloneMode());

  const lastFocusRefetchRef = useRef(0);

  // Fallback: refetch notifications when window regains focus (throttled to 45s)
  useEffect(() => {
    const onFocus = () => {
      const now = Date.now();
      if (now - lastFocusRefetchRef.current < 45_000) return;
      lastFocusRefetchRef.current = now;
      void refetch();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refetch]);

  // Listen to sw.js postMessage to immediately refetch open tabs
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "KCALIO_PUSH_EVENT") {
        dispatch(
          baseApi.util.invalidateTags([
            "Notifications",
            "FoodRequests",
            "AdminFoodRequests",
            "Foods",
            "AdminFoods",
          ])
        );
      }
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () =>
      navigator.serviceWorker.removeEventListener("message", onMessage);
  }, [dispatch]);

  async function handleEnablePush() {
    if (
      !("Notification" in window) ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    ) {
      setPermission("unsupported");
      toast.error("Push notifications are not supported in this browser.");
      return;
    }

    if (isIosBrowser() && !isStandaloneMode()) {
      toast.info(
        "On iOS 16.4+, tap Share → Add to Home Screen first, then enable notifications from the installed app."
      );
      return;
    }

    const vapidKey = keyData?.publicKey;
    if (!vapidKey) {
      toast.error("Push notifications are not configured on the server yet.");
      return;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result !== "granted") {
        toast.error(
          result === "denied"
            ? "Notifications were blocked. Enable them in your browser settings."
            : "Notification permission was dismissed."
        );
        return;
      }

      const registration = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidKey),
        });
      }

      const json = subscription.toJSON();
      if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
        throw new Error("Incomplete push subscription returned by browser.");
      }

      await registerSub({
        endpoint: json.endpoint,
        keys: {
          p256dh: json.keys.p256dh,
          auth: json.keys.auth,
        },
      }).unwrap();

      toast.success("Push notifications enabled for this device.");
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string }; message?: string })?.data?.error ||
        (err as { message?: string })?.message ||
        "Could not enable push notifications.";
      toast.error(msg);
    }
  }

  async function handleNotificationClick(n: NotificationDTO) {
    if (!n.readAt) {
      await markRead(n.id).catch(() => undefined);
    }
    router.push(n.url || "/dashboard");
  }

  const notifications = data?.notifications ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label={`Notifications (${unreadCount} unread)`}
          className="relative"
        >
          <Bell className="size-4" aria-hidden="true" />
          {unreadCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-[min(20rem,calc(100vw-2rem))] rounded-2xl p-2">
        <div className="flex items-center justify-between px-2 py-1.5">
          <span className="text-sm font-semibold text-foreground">
            Notifications
          </span>
          {unreadCount > 0 && (
            <Button
              type="button"
              size="xs"
              variant="ghost"
              disabled={isMarkingAll}
              onClick={() => void markAllRead()}
              className="gap-1 text-xs"
            >
              <CheckCheck className="size-3.5" aria-hidden="true" />
              Mark all read
            </Button>
          )}
        </div>

        {showIosHint && (
          <div className="mx-1 mb-2 flex items-start gap-2 rounded-lg border border-sky-500/30 bg-sky-500/10 p-2 text-[11px] text-sky-700 dark:text-sky-300">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>
              On iOS 16.4+, add Kcalio to your Home Screen to enable push
              notifications.
            </span>
          </div>
        )}

        {permission === "default" && !showIosHint && (
          <div className="mx-1 mb-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={isSubscribing}
              onClick={handleEnablePush}
              className="w-full gap-1.5 text-xs"
            >
              <BellRing className="size-3.5 text-primary" aria-hidden="true" />
              Enable notifications
            </Button>
          </div>
        )}

        {permission === "denied" && (
          <div className="mx-1 mb-2 flex items-center gap-1.5 rounded-lg bg-muted/50 px-2 py-1.5 text-[11px] text-muted-foreground">
            <BellOff className="size-3.5 shrink-0" aria-hidden="true" />
            Notifications blocked in browser settings.
          </div>
        )}

        {permission === "unsupported" && (
          <div className="mx-1 mb-2 flex items-center gap-1.5 rounded-lg bg-muted/50 px-2 py-1.5 text-[11px] text-muted-foreground">
            <BellOff className="size-3.5 shrink-0" aria-hidden="true" />
            Push notifications unsupported on this browser.
          </div>
        )}

        <DropdownMenuSeparator />

        {isError ? (
          <div className="p-2">
            <QueryErrorState
              title="Unable to load notifications"
              onRetry={() => void refetch()}
              compact
            />
          </div>
        ) : notifications.length === 0 ? (
          <div className="py-6 text-center text-xs text-muted-foreground">
            No notifications yet.
          </div>
        ) : (
          <div className="max-h-72 space-y-1 overflow-y-auto py-1">
            {notifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => void handleNotificationClick(n)}
                className={cn(
                  "flex w-full flex-col gap-0.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-muted/60",
                  !n.readAt && "bg-primary/8"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-foreground">
                    {n.title}
                  </span>
                  {!n.readAt && (
                    <Badge className="h-4 px-1 text-[9px]">New</Badge>
                  )}
                </div>
                <p className="line-clamp-2 text-[11px] text-muted-foreground">
                  {n.body}
                </p>
              </button>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
