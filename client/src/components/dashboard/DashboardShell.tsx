"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Award,
  ClipboardList,
  Dumbbell,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  UserCircle,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AuthThemeToggler } from "@/components/AuthThemeToggler";
import { LogoutConfirmModal } from "@/components/auth/LogoutConfirmModal";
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
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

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
            href: "/admin/categories",
            label: "Categories",
            icon: FolderTree,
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
            href: "/admin/badges",
            label: "Badges",
            icon: Award,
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
            href: "/dashboard/categories",
            label: "Categories",
            icon: FolderTree,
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

  const activeNav = navItems.find((item) =>
    item.href === "/dashboard" || item.href === "/admin"
      ? pathname === item.href
      : pathname.startsWith(item.href)
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-sidebar-border lg:bg-sidebar/95 lg:backdrop-blur-xl">
        <div className="flex h-16 items-center border-b border-sidebar-border px-4">
          <Link
            href={user?.role === Role.ADMIN ? "/admin" : "/dashboard"}
            aria-label={appName}
            className="flex h-11 w-full items-center justify-center overflow-hidden rounded-md"
          >
            <Image
              src="/logo/logo.webp"
              alt={`${appName} logo`}
              width={220}
              height={44}
              className="h-10 w-full object-contain"
              priority
            />
          </Link>
        </div>

        <nav
          aria-label="Primary sidebar"
          className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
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
                  "flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
                  active
                    ? "kcalio-lime-glow bg-sidebar-primary font-semibold text-sidebar-primary-foreground"
                    : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-sidebar-border p-3">
          {user?.role !== Role.ADMIN && (
            <div className="rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/15 via-accent to-transparent p-4">
              <p className="text-xs font-semibold text-foreground">
                Daily Target: {(user?.dailyCalorieGoal ?? 2000).toLocaleString()} kcal
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Manage goals &amp; sessions in Profile.
              </p>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 rounded-2xl border border-border/60 bg-card p-2.5 shadow-sm">
            <Link
              href="/profile"
              className="flex min-w-0 flex-1 items-center gap-2.5"
            >
              <UserAvatar
                id={user?.id}
                role={user?.role}
                name={user?.name}
                gender={user?.gender}
                avatar={user?.avatar}
                size="sm"
                rounded="md"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-foreground">
                  {user?.name || "Account"}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {user?.username ? `@${user.username}` : user?.email || ""}
                </p>
              </div>
            </Link>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={isLoggingOut}
              onClick={() => setLogoutModalOpen(true)}
              aria-label="Sign Out"
              className="shrink-0 rounded-md text-muted-foreground hover:text-destructive"
            >
              <LogOut className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col lg:pl-64">
        <a
          href="#dashboard-main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-primary-foreground"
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
            <aside className="kcalio-page-enter relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-border bg-sidebar p-4 shadow-2xl">
              <div className="flex items-center justify-between gap-2 pb-4">
                <Link
                  href={user?.role === Role.ADMIN ? "/admin" : "/dashboard"}
                  aria-label={appName}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex h-10 flex-1 items-center overflow-hidden rounded-md"
                >
                  <Image
                    src="/logo/logo.webp"
                    alt={`${appName} logo`}
                    width={200}
                    height={40}
                    className="h-9 w-full object-contain object-left"
                  />
                </Link>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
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
                        "flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
                        active
                          ? "kcalio-lime-glow bg-lime-400 font-semibold text-emerald-950"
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
                <div className="mt-auto rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/15 to-transparent p-4">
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

        {/* Sticky Topbar */}
        <header className="sticky top-0 z-20 border-b border-border/60 bg-background/80 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-md lg:hidden"
              >
                <Menu className="size-4" aria-hidden="true" />
              </Button>

              <Link
                href={user?.role === Role.ADMIN ? "/admin" : "/dashboard"}
                className="flex items-center gap-2 lg:hidden"
              >
                <div className="flex size-10 items-center justify-center overflow-hidden rounded-md border border-border/60 bg-white">
                  <Image
                    src="/logo/logo.webp"
                    alt={`${appName} logo`}
                    width={40}
                    height={40}
                    className="size-full object-contain p-0.5"
                    priority
                  />
                </div>
              </Link>

              <div>
                <p className="text-sm font-semibold tracking-tight text-foreground">
                  {activeNav?.label ?? appName}
                </p>
                <p className="hidden text-xs text-muted-foreground sm:block">
                  {user?.role === Role.ADMIN
                    ? t("shell.adminSubtitle")
                    : t("shell.userSubtitle")}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <NotificationsBell />
              <AuthThemeToggler />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={user?.name ? `${user.name} account menu` : "Account menu"}
                    className="size-10 rounded-md border-border/70 bg-card p-0 shadow-2xs"
                  >
                    <UserAvatar
                      id={user?.id}
                      role={user?.role}
                      name={user?.name}
                      gender={user?.gender}
                      avatar={user?.avatar}
                      size="sm"
                      rounded="md"
                    />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 rounded-2xl p-1.5">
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
                    onClick={() => setLogoutModalOpen(true)}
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
          className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-5 pb-28 sm:px-6 sm:pt-6 lg:px-8 lg:pb-10"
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
          <div key={pathname} className="kcalio-page-enter">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav aria-label="Mobile bottom" className="fixed inset-x-3 bottom-3 z-40 rounded-3xl border border-border/70 bg-card/92 shadow-2xl backdrop-blur-xl lg:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <ul className="grid grid-cols-5 items-end px-1 py-1.5">
          {navItems.slice(0, 2).map((item) => { const Icon = item.icon; const active = item.href === "/dashboard" || item.href === "/admin" ? pathname === item.href : pathname.startsWith(item.href); return (
            <li key={item.href}><Link href={item.href} aria-current={active ? "page" : undefined} className={cn("flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-[10px] font-medium transition-colors", active ? "bg-lime-400/25 text-foreground" : "text-muted-foreground")}><Icon className="size-5" aria-hidden="true" /><span className="max-w-full truncate">{item.label}</span></Link></li> ); })}
          <li className="flex justify-center"><Link href={user?.role === Role.ADMIN ? "/admin/foods" : "/dashboard"} aria-label={user?.role === Role.ADMIN ? "Add food" : "Log meal"} className="kcalio-lime-glow -mt-6 flex size-14 items-center justify-center rounded-full bg-lime-400 text-emerald-950 shadow-xl transition-transform active:scale-95"><Plus className="size-7" aria-hidden="true" /></Link></li>
          {navItems.slice(2, 4).map((item) => { const Icon = item.icon; const active = pathname.startsWith(item.href); return (
            <li key={item.href}><Link href={item.href} aria-current={active ? "page" : undefined} className={cn("flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-[10px] font-medium transition-colors", active ? "bg-lime-400/25 text-foreground" : "text-muted-foreground")}><Icon className="size-5" aria-hidden="true" /><span className="max-w-full truncate">{item.label}</span></Link></li> ); })}
        </ul>
      </nav>

      <LogoutConfirmModal
        open={logoutModalOpen}
        onOpenChange={setLogoutModalOpen}
        onConfirm={handleLogout}
        isLoggingOut={isLoggingOut}
      />
    </div>
  );
}
