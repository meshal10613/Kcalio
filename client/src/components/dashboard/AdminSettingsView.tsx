"use client";

import { useState, type FormEvent } from "react";
import {
  Bell,
  Globe,
  Loader2,
  Lock,
  Megaphone,
  Save,
  Settings,
  ShieldAlert,
  UserPlus,
  UtensilsCrossed,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AdminSettingsSkeleton } from "@/components/skeletons/PageSkeletons";
import { cn } from "@/lib/utils";
import {
  useGetAdminSiteSettingsQuery,
  useUpdateAdminSiteSettingsMutation,
} from "@/store/api/settingsApi";

export function AdminSettingsView() {
  const { data, isLoading, isError, refetch } = useGetAdminSiteSettingsQuery();
  const [updateSettings, { isLoading: isSaving }] =
    useUpdateAdminSiteSettingsMutation();

  const settings = data?.settings;
  const [defaultGoalDraft, setDefaultGoalDraft] = useState<string | null>(null);
  const [maxPendingDraft, setMaxPendingDraft] = useState<string | null>(null);
  const [bannerDraft, setBannerDraft] = useState<string | null>(null);

  const defaultGoal =
    defaultGoalDraft ?? String(settings?.defaultDailyCalorieGoal ?? 2000);
  const maxPending =
    maxPendingDraft ?? String(settings?.maxPendingFoodRequests ?? 5);
  const banner = bannerDraft ?? (settings?.announcementBanner ?? "");

  async function handleToggle(
    key:
      | "registrationEnabled"
      | "loginEnabled"
      | "maintenanceMode"
      | "foodRequestsEnabled"
      | "publicProfilesEnabled"
      | "pushNotificationsEnabled",
    nextValue: boolean,
    label: string
  ) {
    try {
      await updateSettings({ [key]: nextValue }).unwrap();
      toast.success(`${label} ${nextValue ? "enabled" : "disabled"}.`);
    } catch {
      toast.error(`Failed to update ${label.toLowerCase()}.`);
    }
  }

  async function handleSaveNumericAndBanner(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const goalNum = Number(defaultGoal);
    const maxPendingNum = Number(maxPending);
    if (!Number.isInteger(goalNum) || goalNum < 800 || goalNum > 10000) {
      toast.error("Default calorie goal must be between 800 and 10,000 kcal.");
      return;
    }
    if (
      !Number.isInteger(maxPendingNum) ||
      maxPendingNum < 1 ||
      maxPendingNum > 50
    ) {
      toast.error("Max pending food requests must be between 1 and 50.");
      return;
    }
    try {
      await updateSettings({
        defaultDailyCalorieGoal: goalNum,
        maxPendingFoodRequests: maxPendingNum,
        announcementBanner: banner.trim() ? banner.trim() : null,
      }).unwrap();
      setDefaultGoalDraft(null);
      setMaxPendingDraft(null);
      setBannerDraft(null);
      toast.success("Platform limits and banner updated.");
    } catch {
      toast.error("Could not save platform settings.");
    }
  }

  if (isLoading) {
    return <AdminSettingsSkeleton />;
  }

  if (isError || !settings) {
    return (
      <Card className="kcalio-card-enter kcalio-hover-lift min-w-0 rounded-3xl border border-border/70 bg-card text-card-foreground shadow-[0_18px_45px_-24px_rgb(6_78_59/0.28)] dark:shadow-[0_18px_45px_-20px_rgb(163_230_53/0.16)]">
        <CardHeader>
          <CardTitle>Unable to load site settings</CardTitle>
          <CardDescription>
            Check server connectivity and try again.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={() => refetch()} className="min-h-11 gap-1.5 rounded-full border-border bg-card px-4 text-foreground hover:bg-accent hover:text-accent-foreground">
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const toggleItems = [
    {
      key: "registrationEnabled" as const,
      title: "New User Registration",
      description:
        "Allow new visitors to create accounts via /register and POST /auth/register.",
      value: settings.registrationEnabled,
      icon: UserPlus,
      tone: settings.registrationEnabled ? "text-emerald-600" : "text-rose-600",
    },
    {
      key: "loginEnabled" as const,
      title: "User Sign-In",
      description:
        "Allow non-admin users to sign in. Administrators can always sign in.",
      value: settings.loginEnabled,
      icon: Lock,
      tone: settings.loginEnabled ? "text-emerald-600" : "text-amber-600",
    },
    {
      key: "maintenanceMode" as const,
      title: "Maintenance Mode Banner",
      description:
        "Display a site-wide maintenance warning across login and dashboard pages.",
      value: settings.maintenanceMode,
      icon: ShieldAlert,
      tone: settings.maintenanceMode ? "text-amber-600" : "text-muted-foreground",
    },
    {
      key: "foodRequestsEnabled" as const,
      title: "User Food Requests",
      description:
        "Allow users to submit new food requests when an item is missing from the catalog.",
      value: settings.foodRequestsEnabled,
      icon: UtensilsCrossed,
      tone: settings.foodRequestsEnabled ? "text-emerald-600" : "text-muted-foreground",
    },
    {
      key: "publicProfilesEnabled" as const,
      title: "Public Profile Sharing",
      description:
        "Allow public /u/[username] share links for user profiles and badges.",
      value: settings.publicProfilesEnabled,
      icon: Globe,
      tone: settings.publicProfilesEnabled ? "text-emerald-600" : "text-muted-foreground",
    },
    {
      key: "pushNotificationsEnabled" as const,
      title: "Web Push Notifications",
      description:
        "Enable push notifications for food request approvals, rejections, and admin alerts.",
      value: settings.pushNotificationsEnabled,
      icon: Bell,
      tone: settings.pushNotificationsEnabled ? "text-emerald-600" : "text-muted-foreground",
    },
  ];

  return (
    <div className="kcalio-page-enter w-full min-w-0 space-y-5 sm:space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold tracking-tight text-balance text-foreground sm:text-3xl">
            <Settings className="size-8 shrink-0 rounded-2xl bg-lime-400/25 p-1.5 text-emerald-700 dark:text-lime-300" aria-hidden="true" />
            Platform Settings
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-pretty text-muted-foreground">
            Control registration, access, feature availability, and site-wide defaults.
          </p>
        </div>
        <Badge
          variant="outline"
          className={cn(
            "w-fit rounded-full px-3.5 py-1.5 text-xs font-semibold",
            settings.registrationEnabled
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          )}
        >
          {settings.registrationEnabled ? "Registration Open" : "Registration Closed"}
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {toggleItems.map((item, index) => {
          const Icon = item.icon;
          return (
            <Card
              key={item.key}
              className="kcalio-card-enter kcalio-hover-lift min-w-0 rounded-3xl border border-border/70 bg-card text-card-foreground shadow-[0_18px_45px_-24px_rgb(6_78_59/0.28)] dark:shadow-[0_18px_45px_-20px_rgb(163_230_53/0.16)]"
              style={{ animationDelay: `${index * 60}ms` }}
            >
              <CardContent className="flex items-start justify-between gap-4 p-5">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-2xl bg-lime-400/20 dark:bg-lime-400/10">
                    <Icon className={cn("size-5", item.tone)} aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-foreground">
                      {item.title}
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.value}
                  aria-label={item.title}
                  disabled={isSaving}
                  onClick={() =>
                    handleToggle(item.key, !item.value, item.title)
                  }
                  className={cn(
                    "relative mt-1 inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors before:absolute before:-inset-2 before:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50",
                    item.value ? "bg-lime-400 shadow-[0_8px_20px_-8px_rgb(163_230_53/0.9)]" : "bg-muted-foreground/30"
                  )}
                >
                  <span
                    className={cn(
                      "pointer-events-none block size-6 rounded-full bg-white shadow-sm transition-transform",
                      item.value ? "translate-x-[1.375rem]" : "translate-x-0"
                    )}
                  />
                </button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="kcalio-card-enter kcalio-hover-lift min-w-0 rounded-3xl border border-border/70 bg-card text-card-foreground shadow-[0_18px_45px_-24px_rgb(6_78_59/0.28)] dark:shadow-[0_18px_45px_-20px_rgb(163_230_53/0.16)]" style={{ animationDelay: "120ms" }}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Megaphone className="size-5 shrink-0 rounded-lg bg-lime-400/25 p-1 text-emerald-700 dark:text-lime-300" aria-hidden="true" />
            Defaults &amp; Site-Wide Announcement
          </CardTitle>
          <CardDescription>
            Configure default values for new accounts, request quotas, and an optional global banner.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveNumericAndBanner} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="defaultDailyCalorieGoal">
                  Default Daily Calorie Goal (kcal)
                </Label>
                <Input
                  id="defaultDailyCalorieGoal"
                  type="number"
                  min={800}
                  max={10000}
                  value={defaultGoal}
                  onChange={(e) => setDefaultGoalDraft(e.target.value)}
                  className="min-h-11 rounded-2xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="maxPendingFoodRequests">
                  Max Pending Food Requests per User
                </Label>
                <Input
                  id="maxPendingFoodRequests"
                  type="number"
                  min={1}
                  max={50}
                  value={maxPending}
                  onChange={(e) => setMaxPendingDraft(e.target.value)}
                  className="min-h-11 rounded-2xl"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="announcementBanner">
                Global Announcement Banner (optional)
              </Label>
              <Input
                id="announcementBanner"
                type="text"
                maxLength={500}
                placeholder="e.g. Scheduled maintenance tonight at 11 PM UTC+6..."
                value={banner}
                onChange={(e) => setBannerDraft(e.target.value)}
                className="min-h-11 rounded-2xl"
              />
            </div>

            <div className="flex flex-wrap justify-end">
              <Button type="submit" disabled={isSaving} className="min-h-11 gap-1.5 rounded-full bg-lime-400 px-5 font-semibold text-emerald-950 shadow-[0_10px_24px_-10px_rgb(163_230_53/0.9)] hover:bg-lime-300 focus-visible:ring-lime-400/60 w-full sm:w-auto">
                {isSaving ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="size-4" aria-hidden="true" />
                )}
                Save Configuration
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
