"use client";

import { useState } from "react";
import { Award, RefreshCw, Users } from "lucide-react";
import {
  BadgeUnlockModal,
  type BadgeUnlockPreviewData,
} from "@/components/dashboard/BadgeUnlockModal";
import { MilestoneBadgeEmblem } from "@/components/dashboard/MilestoneBadgeEmblem";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useGetAdminBadgesQuery } from "@/store/api/authApi";

export function AdminBadgesView() {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [selectedBadge, setSelectedBadge] =
    useState<BadgeUnlockPreviewData | null>(null);

  const { data, isLoading, isFetching, isError, refetch } =
    useGetAdminBadgesQuery();

  const badges = data?.badges ?? [];
  const totalUsers = data?.totalUsers ?? 0;

  return (
    <div className="kcalio-page-enter w-full min-w-0 space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 sm:items-center">
        <div>
          <p className="inline-flex w-fit items-center rounded-full bg-lime-400/25 px-3 py-1 text-[11px] font-bold tracking-wider text-emerald-800 uppercase dark:bg-lime-400/15 dark:text-lime-300">
            Administrator Controls
          </p>
          <h1 className="flex items-center gap-2 mt-2 flex-wrap text-2xl font-bold tracking-tight text-balance text-foreground sm:text-3xl">
            <Award className="size-8 shrink-0 rounded-2xl bg-lime-400/25 p-1.5 text-emerald-700 dark:text-lime-300" aria-hidden="true" />
            Milestone Badges
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-pretty text-muted-foreground">
            Hover any badge to play its crest animation, or click to preview the unlock modal.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={isFetching}
          onClick={() => void refetch()}
          className="min-h-11 gap-1.5 rounded-full border-border bg-card px-4 text-foreground hover:bg-accent hover:text-accent-foreground"
        >
          <RefreshCw
            className={cn("size-4", isFetching && "animate-spin")}
            aria-hidden="true"
          />
          Refresh
        </Button>
      </div>

      <Card className="kcalio-card-enter kcalio-hover-lift min-w-0 rounded-3xl border border-border/70 bg-card text-card-foreground shadow-[0_18px_45px_-24px_rgb(6_78_59/0.28)] dark:shadow-[0_18px_45px_-20px_rgb(163_230_53/0.16)]" style={{ animationDelay: "70ms" }}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="size-5 shrink-0 rounded-lg bg-lime-400/25 p-1 text-emerald-700 dark:text-lime-300" aria-hidden="true" />
            All Badges ({badges.length}) · {totalUsers} Registered User(s)
          </CardTitle>
          <CardDescription>
            Earned counts update automatically when users log meals, workouts, or body metrics.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <SkeletonRegion label="Loading badges">
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-2.5 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12">
                {Array.from({ length: 12 }).map((_, index) => (
                  <div
                    key={index}
                    className="flex aspect-square min-h-11 items-center justify-center rounded-2xl border border-border/60 bg-accent/40 p-2"
                  >
                    <Skeleton className="size-10 rounded-full sm:size-11" />
                  </div>
                ))}
              </div>
            </SkeletonRegion>
          ) : isError ? (
            <QueryErrorState
              title="Unable to load badge statistics"
              onRetry={() => void refetch()}
              compact
            />
          ) : (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-2.5 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12">
              {badges.map((badge, index) => {
                const isHovered = activeKey === badge.key;
                const pct =
                  totalUsers > 0
                    ? Math.round((badge.userCount / totalUsers) * 100)
                    : 0;

                return (
                  <button
                    key={badge.key}
                    type="button"
                    aria-label={`${badge.title} — ${badge.userCount} of ${totalUsers} users (${pct}%). Click to preview unlock animation.`}
                    onMouseEnter={() => setActiveKey(badge.key)}
                    onMouseLeave={() =>
                      setActiveKey((prev) => (prev === badge.key ? null : prev))
                    }
                    onFocus={() => setActiveKey(badge.key)}
                    onBlur={() =>
                      setActiveKey((prev) => (prev === badge.key ? null : prev))
                    }
                    onClick={() => {
                      setActiveKey(null);
                      setSelectedBadge({
                        ...badge,
                        totalUsers,
                      });
                    }}
                    style={{ animationDelay: `${Math.min(index, 11) * 40}ms` }}
                    className={cn(
                      "kcalio-card-enter kcalio-hover-lift group relative flex aspect-square min-h-11 cursor-pointer items-center justify-center rounded-2xl border border-border/70 bg-accent/40 p-2 transition-colors outline-none hover:border-lime-400/70 hover:bg-lime-400/15 focus-visible:ring-2 focus-visible:ring-lime-400/60",
                      isHovered && "border-lime-400/80 bg-lime-400/20 shadow-[0_12px_28px_-14px_rgb(163_230_53/0.9)]"
                    )}
                  >
                    <MilestoneBadgeEmblem
                      badgeKey={badge.key}
                      tier={badge.tier}
                      earned
                      isHovered={isHovered}
                      size="xs"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <BadgeUnlockModal
        badge={selectedBadge}
        open={Boolean(selectedBadge)}
        onOpenChange={(open) => {
          if (!open) setSelectedBadge(null);
        }}
      />
    </div>
  );
}
