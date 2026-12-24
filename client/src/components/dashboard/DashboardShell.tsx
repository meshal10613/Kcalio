"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  ClipboardList,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  UserCircle,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AuthThemeToggler } from "@/components/AuthThemeToggler";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Role } from "@/types/enum";
import {
  NotificationsBell,
  unsubscribeCurrentPushDevice,
} from "@/components/dashboard/NotificationsBell";
import { UserAvatar } from "@/components/UserAvatar";
import { useTranslation } from "@/i18n/I18nProvider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { APP_NAME } from "@/lib/env";
import { cn } from "@/lib/utils";
import { useAppSelector } from "@/store";
import { useLogoutMutation } from "@/store/api/authApi";
import { useDeletePushSubscriptionMutation } from "@/store/api/notificationsApi";
import { useGetPublicSiteSettingsQuery } from "@/store/api/settingsApi";

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useTranslation();
  const user = useAppSelector((state) => state.user.user);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();
  const [deletePushSubscription] = useDeletePushSubscriptionMutation();
  const { data: siteSettingsData } = useGetPublicSiteSettingsQuery();
  const siteSettings = siteSettingsData?.settings;
  const appName = APP_NAME;
  const navItems =
    user?.role === Role.ADMIN
      ? [
          {
            href: "/admin",
            label: t("nav.admin.monitor"),
            icon: LayoutDashboard,
          },
          {
            href: "/admin/users",
            label: t("nav.admin.users"),
            icon: Users,
          },
          {
            href: "/admin/foods",
            label: t("nav.admin.foods"),
            icon: UtensilsCrossed,
          },
          {
            href: "/admin/requests",
            label: t("nav.admin.requests"),
            icon: ClipboardList,
          },
          {
            href: "/admin/exercises",
            label: t("nav.admin.exercises"),
            icon: Dumbbell,
          },
          {
            href: "/admin/settings",
            label: t("nav.admin.settings"),
            icon: Settings,
          },
          {
            href: "/profile",
            label: t("nav.admin.profile"),
            icon: UserCircle,
          },
        ]
      : [
          {
            href: "/dashboard",
            label: t("nav.dashboard"),
            icon: LayoutDashboard,
          },
          {
            href: "/dashboard/body",
            label: t("nav.body"),
            icon: Activity,
          },
          {
            href: "/dashboard/workouts",
            label: t("nav.workouts"),
            icon: Dumbbell,
          },
          {
            href: "/profile",
            label: t("nav.profile"),
            icon: UserCircle,
          },
        ];

  async function handleLogout() {
    try {
      await unsubscribeCurrentPushDevice(deletePushSubscription);
      await logout().unwrap();
      toast.success("Signed out safely.");
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <a
        href="#dashboard-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-primary-foreground"
      >
        Skip to dashboard content
      </a>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-border bg-card p-4 shadow-xl">
            <div className="flex items-center justify-between pb-4">
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-white">
                  <Image
                    src="/logo/l.webp"
                    alt={`${appName} logo`}
                    width={32}
                    height={32}
                    className="size-full object-contain p-0.5"
                  />
                </div>
                <span className="font-bold text-foreground">{appName}</span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            </div>

            <nav aria-label="Mobile" className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/dashboard" || item.href === "/admin"
                    ? pathname === item.href
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-full px-3.5 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {user?.role !== Role.ADMIN && (
              <div className="mt-auto rounded-2xl border border-border/70 bg-muted/30 p-3.5">
                <p className="text-xs font-semibold text-foreground">
                  Daily Target: {(user?.dailyCalorieGoal ?? 2000).toLocaleString()} kcal
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Adjust your calorie goal &amp; username in Profile.
                </p>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Top Editorial Pill Navigation Header */}
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-full lg:hidden"
            >
              <Menu className="size-4" aria-hidden="true" />
            </Button>

            <Link
              href={user?.role === Role.ADMIN ? "/admin" : "/dashboard"}
              className="flex items-center gap-2.5"
            >
              <div className="flex size-9 items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-white shadow-2xs">
                <Image
                  src="/logo/l.webp"
                  alt={`${appName} logo`}
                  width={36}
                  height={36}
                  className="size-full object-contain p-0.5"
                  priority
                />
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-bold tracking-tight text-foreground">
                  {appName}
                </p>
                <p className="text-[10px] leading-none text-muted-foreground">
                  {user?.role === Role.ADMIN
                    ? t("shell.adminSubtitle")
                    : t("shell.userSubtitle")}
                </p>
              </div>
            </Link>
          </div>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-1 rounded-full border border-border/70 bg-card/90 p-1 shadow-2xs lg:flex"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/dashboard" || item.href === "/admin"
                  ? pathname === item.href
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium transition-all",
                    active
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                  )}
                >
                  <Icon className="size-3.5" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <NotificationsBell />
            <LanguageSwitcher />
            <AuthThemeToggler />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 gap-2 rounded-full border-border/70 bg-card px-2.5 shadow-2xs"
                >
                  <UserAvatar
                    id={user?.id}
                    role={user?.role}
                    name={user?.name}
                    gender={user?.gender}
                    avatar={user?.avatar}
                    size="xs"
                    rounded="full"
                  />
                  <span className="hidden max-w-32 truncate text-xs font-medium sm:inline">
                    {user?.username ? `@${user.username}` : user?.name || "Account"}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-2xl">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-0.5">
                    <p className="text-sm font-medium leading-none">
                      {user?.name || "Personal Tracker"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {user?.email || ""}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {user?.role !== Role.ADMIN && (
                  <>
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard/body" className="cursor-pointer">
                        <Activity className="mr-2 size-4" aria-hidden="true" />
                        Body &amp; Architecture
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard/workouts" className="cursor-pointer">
                        <Dumbbell className="mr-2 size-4" aria-hidden="true" />
                        Workouts &amp; Burn
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuItem asChild>
                  <Link href="/profile" className="cursor-pointer">
                    <UserCircle className="mr-2 size-4" aria-hidden="true" />
                    Profile &amp; Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  disabled={isLoggingOut}
                  onClick={handleLogout}
                  className="cursor-pointer text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 size-4" aria-hidden="true" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main
        id="dashboard-main"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 px-4 pt-5 pb-24 sm:px-6 sm:pt-6 lg:pb-10"
      >
        {(siteSettings?.maintenanceMode || siteSettings?.announcementBanner) && (
          <div className="mb-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs font-medium text-amber-800 dark:text-amber-200">
            {siteSettings.maintenanceMode && (
              <span className="mr-2 font-semibold">Maintenance Mode:</span>
            )}
            {siteSettings.announcementBanner ||
              "Platform maintenance is currently active."}
          </div>
        )}
        {children}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border/70 bg-card/95 px-2 py-1.5 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto flex max-w-md items-center justify-around gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/dashboard" || item.href === "/admin"
                ? pathname === item.href
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-1 flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[10px] font-medium transition-colors",
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon
                  className={cn("size-4", active && "stroke-[2.25]")}
                  aria-hidden="true"
                />
                <span className="truncate max-w-16">
                  {item.label.split(" ")[0]}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
