"use client";

import { motion } from "motion/react";
import { Award, Flame, Lock, Star } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { MilestoneBadgeDTO } from "@/types/user";

function ScallopedMedallion({ badge }: { badge: MilestoneBadgeDTO }) {
  const isStreak = badge.key.includes("STREAK") || badge.key.includes("PERFECT");
  const countMatch = badge.key.match(/(\d+)$/);
  const centerLabel = countMatch ? countMatch[1] : null;

  const arcColor =
    badge.tier === "gold"
      ? "text-amber-500"
      : badge.tier === "silver"
        ? "text-orange-500"
        : "text-primary";

  return (
    <div className="relative flex size-20 items-center justify-center">
      {/* Scalloped Seal SVG (inspired by Reference 3) */}
      <svg
        viewBox="0 0 100 100"
        className={cn(
          "size-full drop-shadow-xs transition-colors",
          badge.earned
            ? "text-white dark:text-card"
            : "text-muted/80 dark:text-muted/40"
        )}
        aria-hidden="true"
      >
        <path
          d="M50 3 L58 10 L68 6 L73 15 L84 15 L85 26 L94 31 L91 41 L97 50 L91 59 L94 69 L85 74 L84 85 L73 85 L68 94 L58 90 L50 97 L42 90 L32 94 L27 85 L16 85 L15 74 L6 69 L9 59 L3 50 L9 41 L6 31 L15 26 L16 15 L27 15 L32 6 L42 10 Z"
          fill="currentColor"
          stroke={badge.earned ? "rgba(0,0,0,0.08)" : "rgba(0,0,0,0.04)"}
          strokeWidth="1.5"
        />
        {badge.earned && (
          <path
            d="M 50 18 A 32 32 0 0 1 82 50"
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
            className={arcColor}
          />
        )}
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {badge.earned ? (
          <>
            <Star
              className={cn("mb-0.5 size-3 fill-current", arcColor)}
              aria-hidden="true"
            />
            {centerLabel ? (
              <span className={cn("font-mono text-xl font-extrabold leading-none", arcColor)}>
                {centerLabel}
              </span>
            ) : isStreak ? (
              <Flame className={cn("size-6 fill-current", arcColor)} aria-hidden="true" />
            ) : (
              <Award className={cn("size-6", arcColor)} aria-hidden="true" />
            )}
          </>
        ) : (
          <>
            {centerLabel ? (
              <span className="font-mono text-lg font-bold text-muted-foreground/60">
                {centerLabel}
              </span>
            ) : (
              <Lock className="size-4 text-muted-foreground/60" aria-hidden="true" />
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function BadgesPanel({
  badges,
  title = "Milestone Badges",
  onlyEarned = false,
}: {
  badges: MilestoneBadgeDTO[] | undefined;
  title?: string;
  onlyEarned?: boolean;
}) {
  const allBadges = (badges ?? []).filter((b) => (onlyEarned ? b.earned : true));
  const milestoneBadges = allBadges.filter(
    (b) => !b.key.includes("STREAK") && !b.key.includes("PERFECT")
  );
  const streakBadges = allBadges.filter(
    (b) => b.key.includes("STREAK") || b.key.includes("PERFECT")
  );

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

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {group.map((badge, idx) => (
            <motion.div
              key={badge.key}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.24, delay: idx * 0.04 }}
              whileHover={badge.earned ? { y: -3 } : undefined}
              className="flex flex-col items-center rounded-2xl border border-transparent p-3 text-center transition-colors hover:border-border/60 hover:bg-muted/20"
            >
              <ScallopedMedallion badge={badge} />
              <p
                className={cn(
                  "mt-2 text-xs font-semibold",
                  badge.earned ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {badge.title}
              </p>
              <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                {badge.description}
              </p>
              {badge.earned && badge.earnedAt && (
                <span className="mt-1 font-mono text-[10px] font-medium text-primary">
                  {badge.earnedAt.slice(0, 10)}
                </span>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <Card className="rounded-3xl border-border/70 bg-card shadow-xs">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Award className="size-4 text-primary" aria-hidden="true" />
          {title}
        </CardTitle>
        <CardDescription>
          Collect scalloped milestone seals by logging meals, workouts, and streaks.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {allBadges.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
            No milestone badges earned yet.
          </div>
        ) : (
          <>
            {renderGroup("Milestones", milestoneBadges)}
            {renderGroup("Streaks", streakBadges)}
          </>
        )}
      </CardContent>
    </Card>
  );
}
