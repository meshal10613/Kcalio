import { cache } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Dumbbell,
  Flame,
  Target,
  Utensils,
} from "lucide-react";
import { BadgesPanel } from "@/components/dashboard/BadgesPanel";
import { StreaksPanel } from "@/components/dashboard/StreaksPanel";
import { UserAvatar } from "@/components/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getInternalApiBaseUrl } from "@/lib/env";
import type { PublicUserProfile } from "@/types/user";

const fetchPublicProfile = cache(
  async (username: string): Promise<PublicUserProfile | null> => {
    try {
      const res = await fetch(
        `${getInternalApiBaseUrl()}/api/v1/users/public/${encodeURIComponent(username)}`,
        { cache: "no-store" }
      );
      if (!res.ok) return null;
      const data = (await res.json()) as { profile: PublicUserProfile };
      return data.profile;
    } catch {
      return null;
    }
  }
);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const profile = await fetchPublicProfile(username);
  if (!profile) {
    return {
      title: "Profile Not Found",
      robots: { index: false, follow: false },
    };
  }
  const title = `${profile.name} (@${profile.username})`;
  const description = `${profile.name}'s public fitness profile on Kcalio — ${profile.stats.totalWorkoutsCompleted} workouts completed and ${profile.stats.totalMealsLogged} meals logged.`;
  return {
    title,
    description,
    alternates: {
      canonical: `/u/${encodeURIComponent(profile.username)}`,
    },
    openGraph: {
      type: "profile",
      title,
      description,
      url: `/u/${encodeURIComponent(profile.username)}`,
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const profile = await fetchPublicProfile(username);

  if (!profile) {
    notFound();
  }

  const earnedBadges = profile.badges.filter((badge) => badge.earned).length;
  const bestStreak = profile.streaks
    ? Math.max(
        profile.streaks.workoutStreak,
        profile.streaks.calorieStreak,
        profile.streaks.perfectDayStreak,
      )
    : null;

  const heroStats = [
    {
      icon: Target,
      value: profile.dailyCalorieGoal.toLocaleString("en-US"),
      label: "kcal Goal",
      iconClass: "text-emerald-700 dark:text-lime-300",
    },
    {
      icon: Dumbbell,
      value: profile.stats.totalWorkoutsCompleted.toLocaleString("en-US"),
      label: "Workouts",
      iconClass: "text-emerald-600 dark:text-emerald-300",
    },
    {
      icon: Utensils,
      value: profile.stats.totalMealsLogged.toLocaleString("en-US"),
      label: "Meals",
      iconClass: "text-amber-600 dark:text-amber-300",
    },
  ] as const;

  return (
    <main className="kcalio-page-enter relative mx-auto min-h-dvh w-full max-w-4xl min-w-0 space-y-5 overflow-x-clip bg-background px-4 py-6 text-foreground sm:px-6 sm:py-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-72 overflow-hidden"
      >
        <div className="absolute -top-32 left-1/2 h-72 w-[36rem] max-w-none -translate-x-1/2 rounded-full bg-lime-400/15 blur-3xl dark:bg-lime-400/10" />
      </div>

      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border/60 bg-white shadow-sm">
            <Image
              src="/logo/l.webp"
              alt="Kcalio logo"
              width={40}
              height={40}
              className="size-full object-contain p-0.5"
              priority
            />
          </div>
          <Button
            asChild
            variant="outline"
            className="h-11 gap-1.5 rounded-xl bg-card/80 backdrop-blur"
          >
            <Link href="/">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Kcalio Home
            </Link>
          </Button>
        </div>
        <Badge
          variant="secondary"
          className="rounded-full border border-lime-500/30 bg-lime-400/15 px-3 py-1 font-mono text-xs font-semibold text-emerald-800 dark:text-lime-200"
        >
          Public Fitness Profile
        </Badge>
      </div>

      {/* Profile hero */}
      <Card className="kcalio-card-enter relative gap-0 overflow-hidden rounded-3xl border-border/70 bg-card pt-0 shadow-xl shadow-emerald-950/5 dark:shadow-black/30">
        <div
          aria-hidden="true"
          className="relative h-28 overflow-hidden rounded-t-3xl bg-linear-to-br from-emerald-600/25 via-lime-400/25 to-accent sm:h-32 dark:from-emerald-500/20 dark:via-lime-400/15 dark:to-transparent"
        >
          <div className="absolute -top-16 right-8 size-48 rounded-full bg-lime-400/30 blur-2xl dark:bg-lime-400/20" />
          <div className="absolute -bottom-20 left-6 size-48 rounded-full bg-emerald-500/20 blur-2xl" />
          <div className="absolute top-6 right-6 hidden h-9 items-center rounded-xl bg-white/90 px-2.5 shadow-sm sm:flex">
            <Image
              src="/logo/logo.webp"
              alt=""
              width={96}
              height={28}
              className="h-6 w-auto object-contain"
            />
          </div>
        </div>

        <CardContent className="relative px-5 pb-6 sm:px-7">
          <div className="-mt-12 flex flex-col items-center gap-4 text-center sm:-mt-14 sm:flex-row sm:items-end sm:text-left">
            <div className="shrink-0 rounded-[1.75rem] bg-card p-1.5 shadow-lg ring-1 ring-border/60">
              <UserAvatar
                name={profile.name}
                gender={profile.gender}
                avatar={profile.avatar}
                size="xl"
                rounded="2xl"
              />
            </div>
            <div className="min-w-0 flex-1 pb-1">
              <h1 className="flex flex-wrap items-center justify-center gap-1.5 text-2xl font-bold tracking-tight text-balance text-foreground sm:justify-start sm:text-3xl">
                <span className="min-w-0 break-words">{profile.name}</span>
                <BadgeCheck
                  className="size-5 shrink-0 text-emerald-600 dark:text-lime-300"
                  aria-hidden="true"
                />
              </h1>
              <p className="mt-0.5 font-mono text-sm font-semibold break-all text-emerald-700 dark:text-lime-300">
                @{profile.username}
              </p>
              <p className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5 text-xs text-muted-foreground sm:justify-start">
                <CalendarDays className="size-3.5" aria-hidden="true" />
                Member since {profile.stats.memberSince}
              </p>
            </div>
          </div>

          {(bestStreak !== null || earnedBadges > 0) && (
            <ul className="mt-5 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              {bestStreak !== null && (
                <li className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-orange-500/25 bg-orange-500/10 px-3.5 text-sm font-semibold text-orange-700 dark:text-orange-300">
                  <Flame className="size-4" aria-hidden="true" />
                  {bestStreak.toLocaleString("en-US")} day best streak
                </li>
              )}
              {earnedBadges > 0 && (
                <li className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-lime-500/30 bg-lime-400/15 px-3.5 text-sm font-semibold text-emerald-800 dark:text-lime-200">
                  <BadgeCheck className="size-4" aria-hidden="true" />
                  {earnedBadges.toLocaleString("en-US")}{" "}
                  {earnedBadges === 1 ? "badge" : "badges"} earned
                </li>
              )}
            </ul>
          )}

          <dl className="mt-5 grid grid-cols-3 gap-2.5 sm:gap-3">
            {heroStats.map((stat) => (
              <div
                key={stat.label}
                className="kcalio-hover-lift min-w-0 rounded-2xl border border-border/70 bg-accent/50 px-2 py-3.5 text-center sm:px-3"
              >
                <stat.icon
                  className={`mx-auto size-5 ${stat.iconClass}`}
                  aria-hidden="true"
                />
                <dd className="mt-1.5 truncate font-mono text-base font-bold text-foreground sm:text-lg">
                  {stat.value}
                </dd>
                <dt className="mt-0.5 text-[11px] font-medium text-balance text-muted-foreground">
                  {stat.label}
                </dt>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      <div
        className="kcalio-card-enter"
        style={{ animationDelay: "80ms" }}
      >
        <StreaksPanel streaks={profile.streaks} />
      </div>

      <div
        className="kcalio-card-enter"
        style={{ animationDelay: "160ms" }}
      >
        <BadgesPanel
          badges={profile.badges}
          title="Earned Milestone Badges"
          onlyEarned
        />
      </div>

      <div
        className="kcalio-card-enter space-y-3 pb-2"
        style={{ animationDelay: "240ms" }}
      >
        <Button
          asChild
          className="h-11 w-full rounded-xl bg-lime-400 font-semibold text-emerald-950 shadow-md shadow-lime-500/25 transition hover:bg-lime-300 focus-visible:ring-2 focus-visible:ring-lime-500 focus-visible:ring-offset-2 dark:shadow-lime-400/10"
        >
          <Link href="/register">
            Start tracking with Kcalio
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Kcalio · Your Calories, Under Control
        </p>
      </div>
    </main>
  );
}
