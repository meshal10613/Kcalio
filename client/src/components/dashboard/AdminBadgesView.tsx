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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            Administrator Controls
          </p>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
            <Award className="size-6 text-primary" aria-hidden="true" />
            Milestone Badges
          </h1>
          <p className="text-sm text-muted-foreground">
            Hover any badge to play its crest animation, or click to preview the unlock modal.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={isFetching}
          onClick={() => void refetch()}
          className="h-10 gap-1.5 rounded-md"
        >
          <RefreshCw
            className={cn("size-4", isFetching && "animate-spin")}
            aria-hidden="true"
          />
          Refresh
        </Button>
      </div>

      <Card className="rounded-md border-border/70 bg-card shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="size-4 text-primary" aria-hidden="true" />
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
                    className="flex aspect-square items-center justify-center rounded-md border border-border/60 p-2"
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
              {badges.map((badge) => {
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
                    className={cn(
                      "group relative flex aspect-square cursor-pointer items-center justify-center rounded-md border border-border/70 bg-card p-2 transition-colors outline-none hover:border-primary/45 hover:bg-muted/25 focus-visible:ring-2 focus-visible:ring-primary/50",
                      isHovered && "border-primary/50 shadow-md"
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
