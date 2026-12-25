"use client";

import { useState } from "react";
import { Award, CheckCircle2, Lock } from "lucide-react";
import {
  BadgeDetailsPopover,
  computeBadgePopoverAnchor,
  type BadgePopoverAnchor,
} from "@/components/dashboard/BadgeDetailsPopover";
import { MilestoneBadgeEmblem } from "@/components/dashboard/MilestoneBadgeEmblem";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { MilestoneBadgeDTO } from "@/types/user";

export function BadgesPanel({
  badges,
  title = "Milestone Badges",
  onlyEarned = false,
}: {
  badges: MilestoneBadgeDTO[] | undefined;
  title?: string;
  onlyEarned?: boolean;
}) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [popoverAnchor, setPopoverAnchor] = useState<BadgePopoverAnchor | null>(
    null
  );

  const allBadges = (badges ?? []).filter((b) => (onlyEarned ? b.earned : true));
  const activeBadge = allBadges.find((b) => b.key === activeKey) ?? null;

  const isStreakBadge = (key: string) =>
    key.includes("STREAK") || key === "PERFECT_DAY_1";

  const milestoneBadges = allBadges.filter((b) => !isStreakBadge(b.key));
  const streakBadges = allBadges.filter((b) => isStreakBadge(b.key));

  const renderGroup = (label: string, group: MilestoneBadgeDTO[]) => {
    if (group.length === 0) return null;
    const earnedInGroup = group.filter((b) => b.earned).length;

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-dashed border-border/80 pb-2">
          <span className="text-[11px] font-bold tracking-widest text-muted-foreground uppercase">
            {label}
          </span>
          <span className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
            {earnedInGroup}/{group.length}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-2.5 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12">
          {group.map((badge) => {
            const isHovered = activeKey === badge.key;

            return (
              <div
                key={badge.key}
                tabIndex={0}
                aria-label={`${badge.title} (${badge.earned ? "Earned" : "Locked"})`}
                onMouseEnter={(e) => {
                  setActiveKey(badge.key);
                  setPopoverAnchor(computeBadgePopoverAnchor(e.currentTarget));
                }}
                onMouseLeave={() => {
                  setActiveKey((prev) => (prev === badge.key ? null : prev));
                  setPopoverAnchor(null);
                }}
                onFocus={(e) => {
                  setActiveKey(badge.key);
                  setPopoverAnchor(computeBadgePopoverAnchor(e.currentTarget));
                }}
                onBlur={() => {
                  setActiveKey((prev) => (prev === badge.key ? null : prev));
                  setPopoverAnchor(null);
                }}
                className={cn(
                  "relative flex aspect-square cursor-pointer items-center justify-center rounded-xl border border-border/60 bg-card p-2 transition-colors outline-none hover:border-primary/45 hover:bg-muted/20 focus-visible:ring-2 focus-visible:ring-primary/50",
                  isHovered && "border-primary/50 shadow-md"
                )}
              >
                <div className="relative flex items-center justify-center">
                  <MilestoneBadgeEmblem
                    badgeKey={badge.key}
                    tier={badge.tier}
                    earned={badge.earned}
                    isHovered={isHovered}
                    size="xs"
                  />
                  {!badge.earned && (
                    <span className="absolute -right-1 -bottom-1 flex size-4 items-center justify-center rounded-xl border border-border bg-card shadow-sm">
                      <Lock className="size-2.5 text-muted-foreground" aria-hidden="true" />
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <Card className="rounded-xl border-border/60 bg-card kcalio-hover-lift">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Award className="size-4 text-primary" aria-hidden="true" />
          {title}
        </CardTitle>
        <CardDescription>
          Hover or focus any badge to inspect its requirement and animate its crest.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {allBadges.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
            No milestone badges earned yet.
          </div>
        ) : (
          <>
            {renderGroup("Milestones", milestoneBadges)}
            {renderGroup("Streaks", streakBadges)}
          </>
        )}
      </CardContent>

      <BadgeDetailsPopover anchor={activeBadge ? popoverAnchor : null}>
        {activeBadge && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-foreground">
                {activeBadge.title}
              </p>
              <Badge
                variant="outline"
                className="px-1.5 py-0 text-[10px] capitalize"
              >
                {activeBadge.tier}
              </Badge>
            </div>
            <p className="text-[11px] leading-snug text-muted-foreground">
              {activeBadge.description}
            </p>
            <div className="flex items-center gap-1 pt-0.5 text-[10px] font-medium">
              {activeBadge.earned ? (
                <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="size-3" aria-hidden="true" />
                  Earned
                </span>
              ) : (
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Lock className="size-3" aria-hidden="true" />
                  Locked
                </span>
              )}
            </div>
          </div>
        )}
      </BadgeDetailsPopover>
    </Card>
  );
}
