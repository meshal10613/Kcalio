"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserCircle,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AuthThemeToggler } from "@/components/AuthThemeToggler";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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

const NAV_ITEMS = [
  {
    href: "/dashboard",
    label: "Nutrition Overview",
    icon: LayoutDashboard,
  },
  {
    href: "/dashboard/body",
    label: "Body & Architecture",
    icon: Activity,
  },
  {
    href: "/dashboard/workouts",
    label: "Workouts & Burn",
    icon: Dumbbell,
  },
  {
    href: "/dashboard/profile",
    label: "Profile & Goal",
    icon: UserCircle,
  },
];

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAppSelector((state) => state.user.user);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();
  const appName = APP_NAME;
  const navItems =
    user?.role === "ADMIN"
      ? [
          ...NAV_ITEMS,
          {
            href: "/dashboard/admin",
            label: "User Management",
            icon: ShieldCheck,
          },
        ]
      : NAV_ITEMS;

  const initials = (user?.name || "KC")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  async function handleLogout() {
    try {
      await logout().unwrap();
      toast.success("Signed out safely.");
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <div className="flex min-h-screen bg-background">
      <a
        href="#dashboard-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-primary-foreground"
      >
        Skip to dashboard content
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-sidebar-border px-5">
          <div className="flex size-9 items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-white shadow-xs">
            <Image
              src="/logo/l.webp"
              alt={`${appName} logo`}
              width={36}
              height={36}
              className="size-full object-contain p-0.5"
              priority
            />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-sidebar-foreground">
              {appName}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Your Calories, Under Control
            </p>
          </div>
        </div>

        <nav aria-label="Primary" className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-2xs"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-sidebar-border p-3">
          <div className="rounded-xl border border-border/60 bg-background/60 p-3">
            <p className="text-xs font-medium text-foreground">
              Daily Target: {(user?.dailyCalorieGoal ?? 2000).toLocaleString()} kcal
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Adjust goal &amp; food library anytime in Profile.
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-border bg-sidebar p-4 shadow-xl">
            <div className="flex items-center justify-between pb-4">
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center overflow-hidden rounded-lg border border-border/60 bg-white">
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
                  item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium",
                      active
                        ? "bg-sidebar-accent text-sidebar-accent-foreground"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border/70 bg-background/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden"
            >
              <Menu className="size-4" aria-hidden="true" />
            </Button>
            <div className="flex items-center gap-2 lg:hidden">
              <div className="flex size-6 items-center justify-center overflow-hidden rounded-md border border-border/60 bg-white">
                <Image
                  src="/logo/l.webp"
                  alt={`${appName} logo`}
                  width={24}
                  height={24}
                  className="size-full object-contain p-0.5"
                />
              </div>
              <span className="text-sm font-bold text-foreground">{appName}</span>
            </div>
            <span className="hidden text-xs font-medium text-muted-foreground lg:inline">
              Personal Calorie &amp; Bangladeshi Meal Analytics
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <AuthThemeToggler />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 gap-2 rounded-lg border-border/70 px-2.5"
                >
                  <Avatar className="size-6">
                    <AvatarFallback className="bg-primary/15 text-[11px] font-semibold text-primary">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden max-w-35 truncate text-xs font-medium sm:inline">
                    {user?.name || "Account"}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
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
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/profile" className="cursor-pointer">
                    <UserCircle className="mr-2 size-4" aria-hidden="true" />
                    Profile &amp; Calorie Goal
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
        </header>

        <main
          id="dashboard-main"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
