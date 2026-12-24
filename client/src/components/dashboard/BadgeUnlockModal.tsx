"use client";

import { motion } from "motion/react";
import { Sparkles } from "lucide-react";
import { MilestoneBadgeEmblem } from "@/components/dashboard/MilestoneBadgeEmblem";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export interface BadgeUnlockPreviewData {
  key: string;
  title: string;
  description: string;
  category: "workout" | "calorie" | "perfect" | "metrics";
  tier: "bronze" | "silver" | "gold";
  userCount?: number;
  totalUsers?: number;
}

const TIER_LEVEL: Record<"bronze" | "silver" | "gold", number> = {
  bronze: 1,
  silver: 2,
  gold: 3,
};

const TIER_BADGE_CLASS: Record<"bronze" | "silver" | "gold", string> = {
  bronze:
    "border-amber-700/30 bg-amber-700/12 text-amber-800 dark:text-amber-300",
  silver:
    "border-sky-500/35 bg-sky-500/12 text-sky-800 dark:text-sky-300",
  gold:
    "border-yellow-500/40 bg-yellow-500/15 text-yellow-700 dark:text-yellow-300",
};

const BURST_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

export function BadgeUnlockModal({
  badge,
  open,
  onOpenChange,
}: {
  badge: BadgeUnlockPreviewData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  if (!badge) return null;

  const hasCounts =
    typeof badge.userCount === "number" && typeof badge.totalUsers === "number";
  const pct =
    hasCounts && (badge.totalUsers ?? 0) > 0
      ? Math.round(((badge.userCount ?? 0) / (badge.totalUsers ?? 1)) * 100)
      : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        onClick={() => onOpenChange(false)}
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
        className="max-w-sm cursor-pointer overflow-hidden rounded-md border-border/80 bg-card p-0 shadow-2xl"
      >
        {/* Top Celebration Stage */}
        <div className="relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-primary/14 via-primary/5 to-transparent px-6 pt-8 pb-5">
          {/* Expanding celebration ring */}
          <motion.div
            key={`${badge.key}-ring`}
            initial={{ scale: 0.45, opacity: 0.85 }}
            animate={{ scale: 1.85, opacity: 0 }}
            transition={{ duration: 0.85, ease: "easeOut" }}
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute size-28 rounded-full border-2",
              badge.tier === "gold"
                ? "border-amber-400/70"
                : badge.tier === "silver"
                  ? "border-sky-400/70"
                  : "border-orange-400/70"
            )}
          />

          {/* Radiating burst particles */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            {BURST_ANGLES.map((deg, idx) => {
              const rad = (deg * Math.PI) / 180;
              const tx = Math.cos(rad) * 74;
              const ty = Math.sin(rad) * 74;
              return (
                <motion.span
                  key={`${badge.key}-${deg}`}
                  initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                  animate={{
                    x: tx,
                    y: ty,
                    scale: [0, 1.25, 0],
                    opacity: [1, 0.9, 0],
                  }}
                  transition={{
                    duration: 0.9,
                    delay: 0.08 + idx * 0.02,
                    ease: "easeOut",
                  }}
                  className={cn(
                    "absolute size-2 rounded-full",
                    idx % 2 === 0 ? "bg-amber-400" : "bg-sky-400"
                  )}
                />
              );
            })}
          </div>

          <motion.div
            key={`${badge.key}-pill`}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="relative z-10 mb-4 inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-bold tracking-wider text-primary uppercase"
          >
            <Sparkles className="size-3.5" aria-hidden="true" />
            Badge Unlocked
          </motion.div>

          {/* Animated Crest Pop-in */}
          <motion.div
            key={`${badge.key}-crest`}
            initial={{ scale: 0.35, rotate: -14, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 16,
            }}
            className="relative z-10 flex items-center justify-center py-2"
          >
            <MilestoneBadgeEmblem
              badgeKey={badge.key}
              tier={badge.tier}
              earned
              isHovered
              size="lg"
              className="size-28 sm:size-28"
            />
          </motion.div>
        </div>

        {/* Badge Details */}
        <div className="space-y-4 px-6 pb-6 text-center">
          <motion.div
            key={`${badge.key}-meta`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.12 }}
            className="space-y-2"
          >
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <Badge
                variant="outline"
                className="rounded-md px-2 py-0.5 text-[11px] capitalize"
              >
                Lv.{TIER_LEVEL[badge.tier]}
              </Badge>
              <Badge
                variant="outline"
                className={cn(
                  "rounded-md px-2 py-0.5 text-[11px] capitalize",
                  TIER_BADGE_CLASS[badge.tier]
                )}
              >
                {badge.tier}
              </Badge>
              <Badge
                variant="outline"
                className="rounded-md px-2 py-0.5 text-[11px] capitalize"
              >
                {badge.category}
              </Badge>
            </div>

            <DialogHeader className="space-y-1 text-center sm:text-center">
              <DialogTitle className="text-xl font-bold tracking-tight text-foreground">
                {badge.title}
              </DialogTitle>
              <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
                {badge.description}
              </DialogDescription>
            </DialogHeader>
          </motion.div>

          {hasCounts && (
            <div className="space-y-1.5 rounded-md border border-border/70 bg-muted/30 p-3 text-left">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">
                  Users who unlocked this
                </span>
                <span className="font-mono font-bold text-foreground">
                  {badge.userCount} / {badge.totalUsers} ({pct}%)
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-md bg-muted">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.55, delay: 0.15, ease: "easeOut" }}
                  className={cn(
                    "h-full rounded-md",
                    badge.tier === "gold"
                      ? "bg-amber-500"
                      : badge.tier === "silver"
                        ? "bg-sky-500"
                        : "bg-orange-500"
                  )}
                />
              </div>
            </div>
          )}

          <p className="pt-1 text-xs font-medium tracking-wide text-muted-foreground/80">
            Tap anywhere to close
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
