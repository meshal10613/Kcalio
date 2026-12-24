import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Dumbbell, Target, Utensils } from "lucide-react";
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

  return (
    <main className="mx-auto min-h-screen max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between gap-3">
        <Button asChild variant="outline" size="sm" className="gap-1.5">
          <Link href="/">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kcalio Home
          </Link>
        </Button>
        <Badge variant="secondary" className="font-mono text-xs">
          Public Fitness Profile
        </Badge>
      </div>

      <Card className="border-border/70 bg-card shadow-xs">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div className="flex items-center gap-4">
            <UserAvatar
              name={profile.name}
              gender={profile.gender}
              avatar={profile.avatar}
              size="xl"
              rounded="2xl"
            />
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                {profile.name}
              </h1>
              <p className="font-mono text-sm text-primary">
                @{profile.username}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Member since {profile.stats.memberSince}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl border border-border/70 bg-muted/25 px-3 py-2">
              <Target className="mx-auto size-4 text-primary" aria-hidden="true" />
              <p className="mt-1 font-mono text-sm font-bold text-foreground">
                {profile.dailyCalorieGoal}
              </p>
              <p className="text-[10px] text-muted-foreground">kcal Goal</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-muted/25 px-3 py-2">
              <Dumbbell className="mx-auto size-4 text-emerald-500" aria-hidden="true" />
              <p className="mt-1 font-mono text-sm font-bold text-foreground">
                {profile.stats.totalWorkoutsCompleted}
              </p>
              <p className="text-[10px] text-muted-foreground">Workouts</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-muted/25 px-3 py-2">
              <Utensils className="mx-auto size-4 text-amber-500" aria-hidden="true" />
              <p className="mt-1 font-mono text-sm font-bold text-foreground">
                {profile.stats.totalMealsLogged}
              </p>
              <p className="text-[10px] text-muted-foreground">Meals</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <StreaksPanel streaks={profile.streaks} />

      <BadgesPanel
        badges={profile.badges}
        title="Earned Milestone Badges"
        onlyEarned
      />
    </main>
  );
}
