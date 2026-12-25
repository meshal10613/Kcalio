"use client";

import { motion } from "motion/react";
import { CheckCircle2, Dumbbell, Flame, Utensils } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { DailyStreaksSummary } from "@/types/user";

const WEEK_DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;

export function AnimatedFireIcon({
  active,
  size = "md",
}: {
  active: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const boxClass =
    size === "lg"
      ? "size-14 rounded-2xl"
      : size === "sm"
        ? "size-8 rounded-xl"
        : "size-11 rounded-2xl";
  const iconClass =
    size === "lg" ? "size-7" : size === "sm" ? "size-4" : "size-5";

  return (
    <motion.div
      className={cn(
        "relative flex shrink-0 items-center justify-center border shadow-2xs",
        boxClass,
        active
          ? "border-orange-300/80 bg-linear-to-b from-orange-400 to-amber-500 text-white dark:border-orange-500/40"
          : "border-border/70 bg-muted/50 text-muted-foreground"
      )}
      animate={
        active
          ? {
              scale: [1, 1.06, 0.98, 1.04, 1],
              rotate: [0, -2.5, 2.5, -1.5, 0],
            }
          : undefined
      }
      transition={{
        duration: 2.2,
        repeat: Infinity,
        ease: "easeInOut",
      }}
    >
      <Flame
        className={cn(iconClass, active ? "fill-white/90 text-white" : "")}
        aria-hidden="true"
      />
    </motion.div>
  );
}

export function StreaksPanel({
  streaks,
}: {
  streaks: DailyStreaksSummary | null | undefined;
}) {
  if (!streaks) return null;

  const todayDow = new Date(`${streaks.todayStatus.date}T12:00:00Z`).getUTCDay();
  const maxStreak = Math.max(
    streaks.workoutStreak,
    streaks.calorieStreak,
    streaks.perfectDayStreak
  );
  const challengeGoal = maxStreak >= 14 ? 30 : maxStreak >= 7 ? 14 : 7;
  const challengePct = Math.min(
    100,
    Math.round((maxStreak / challengeGoal) * 100)
  );

  const items = [
    {
      key: "workout",
      title: "Workout Streak",
      count: streaks.workoutStreak,
      active: streaks.todayStatus.workoutCompleted,
      subtitle:
        streaks.todayStatus.totalPlannedWorkouts > 0
          ? `${streaks.todayStatus.completedWorkouts}/${streaks.todayStatus.totalPlannedWorkouts} planned workouts done`
          : "Plan & complete today's workout",
      icon: Dumbbell,
    },
    {
      key: "calorie",
      title: "Calorie Goal Streak",
      count: streaks.calorieStreak,
      active: streaks.todayStatus.calorieWithinGoal,
      subtitle: `${streaks.todayStatus.totalIntakeKcal} / ${streaks.todayStatus.dailyCalorieGoal} kcal today`,
      icon: Utensils,
    },
    {
      key: "perfect",
      title: "Dual Perfect Streak",
      count: streaks.perfectDayStreak,
      active: streaks.todayStatus.perfectDay,
      subtitle: "Workout + Calorie Goal both hit",
      icon: CheckCircle2,
    },
  ];

  return (
    <Card className="overflow-hidden rounded-3xl border-border/60 bg-card kcalio-hover-lift">
      {/* Warm Editorial Streak Header (inspired by Reference 1) */}
      <div className="border-b border-border/50 bg-linear-to-b from-[#FFF3E3] via-[#FFF9F2] to-card px-5 py-5 dark:from-amber-950/30 dark:via-card dark:to-card">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <AnimatedFireIcon
              active={
                streaks.todayStatus.workoutCompleted ||
                streaks.todayStatus.calorieWithinGoal ||
                maxStreak > 0
              }
              size="lg"
            />
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-3xl font-bold tracking-tight text-orange-600 dark:text-orange-400">
                  {maxStreak}
                </span>
                <span className="text-sm font-semibold text-foreground">
                  day best active streak
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                3 daily streak tracks: Workout, Calorie Limit, and Dual Perfect Day
              </p>
            </div>
          </div>

          {/* 7-Day Weekly Fire Pill Strip */}
          <div className="flex items-center gap-1.5 rounded-2xl border border-orange-200/70 bg-white/85 px-3 py-2 shadow-2xs dark:border-orange-500/20 dark:bg-background/60">
            {WEEK_DAYS.map((day, idx) => {
              const isToday = idx === todayDow;
              const isLit =
                isToday &&
                (streaks.todayStatus.workoutCompleted ||
                  streaks.todayStatus.calorieWithinGoal);
              const isRecent =
                maxStreak > 1 && idx <= todayDow && todayDow - idx < maxStreak;
              const lit = isLit || isRecent;
              return (
                <div key={day} className="flex flex-col items-center gap-1">
                  <span
                    className={cn(
                      "text-[10px] font-medium",
                      isToday ? "text-orange-600 dark:text-orange-400" : "text-muted-foreground"
                    )}
                  >
                    {day}
                  </span>
                  <div
                    className={cn(
                      "flex h-8 w-7 items-center justify-center rounded-lg border transition-colors",
                      lit
                        ? "border-orange-400/70 bg-linear-to-b from-orange-400 to-amber-500 text-white shadow-2xs"
                        : isToday
                          ? "border-orange-300/70 bg-orange-50/70 text-orange-400 dark:bg-orange-950/30"
                          : "border-border/60 bg-muted/40 text-muted-foreground/50"
                    )}
                  >
                    <Flame className={cn("size-3.5", lit && "fill-white")} aria-hidden="true" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Streak Challenge Bar */}
        <div className="mt-4 rounded-2xl border border-border/60 bg-white/80 p-3 dark:bg-background/50">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-foreground">
              {challengeGoal}-day streak challenge
            </span>
            <span className="font-mono text-muted-foreground">
              Day {Math.min(maxStreak, challengeGoal)} of {challengeGoal}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <motion.div
              className="kcalio-striped-bar h-full rounded-full bg-linear-to-r from-orange-400 to-amber-500"
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(4, challengePct)}%` }}
              transition={{ duration: 0.6, ease: "easeOut" }}
            />
          </div>
        </div>
      </div>

      {/* 3 Individual Streak Cards */}
      <CardContent className="grid grid-cols-1 gap-3 p-4 md:grid-cols-3">
        {items.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={item.key}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.05 }}
              className={cn(
                "flex items-center gap-3 rounded-2xl border p-3.5 transition-colors",
                item.active
                  ? "border-orange-300/70 bg-orange-50/50 dark:border-orange-500/30 dark:bg-orange-950/20"
                  : "border-border/70 bg-muted/20"
              )}
            >
              <AnimatedFireIcon
                active={item.active || item.count > 0}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 truncate text-xs font-semibold text-foreground">
                    <Icon className="size-3.5 text-primary" aria-hidden="true" />
                    {item.title}
                  </span>
                  <Badge
                    variant={item.active ? "default" : "secondary"}
                    className={cn(
                      "rounded-full font-mono text-[11px]",
                      item.active && "bg-orange-500 text-white hover:bg-orange-600"
                    )}
                  >
                    {item.count}d
                  </Badge>
                </div>
                <p className="mt-1 truncate text-[11px] text-muted-foreground">
                  {item.subtitle}
                </p>
              </div>
            </motion.div>
          );
        })}
      </CardContent>
    </Card>
  );
}
