"use client";

import { Target } from "lucide-react";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatKcal } from "@/lib/utils";

interface DailyGoalProgressBarProps {
  consumed: number;
  burned?: number;
  goal: number;
  macros?: {
    proteinGrams: number;
    carbsGrams: number;
    fatGrams: number;
  };
  isLoading?: boolean;
}

export function DailyGoalProgressBar({
  consumed,
  burned = 0,
  goal,
  macros,
  isLoading = false,
}: DailyGoalProgressBarProps) {
  if (isLoading) {
    return (
      <Card className="border-border/60"><CardContent className="space-y-3 p-5">
          <Skeleton className="h-5 w-52" />
          <Skeleton className="h-3.5 w-full rounded-full" />
          <Skeleton className="h-4 w-72" />
        </CardContent>
      </Card>
    );
  }

  const safeGoal = Math.max(goal, 1);
  const netConsumed = Math.max(0, consumed - burned);
  const rawPct = Math.round((netConsumed / safeGoal) * 100);
  const barWidth = Math.min(Math.max(rawPct, 0), 100);
  const remaining = goal - consumed + burned;

  const statusTone =
    rawPct > 100
      ? {
          bar: "bg-rose-500",
          pill: "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30",
          label: `Over target by ${formatKcal(Math.abs(remaining))} kcal`,
        }
      : rawPct >= 85
      ? {
          bar: "bg-amber-500",
          pill: "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30",
          label: `Approaching goal — ${formatKcal(remaining)} kcal left`,
        }
      : {
          bar: "bg-emerald-500",
          pill: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
          label: `${formatKcal(remaining)} kcal remaining`,
        };

  const ringR = 84;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC - (barWidth / 100) * ringC;

  return (
    <Card className="kcalio-card-enter kcalio-glass-card overflow-hidden border-border/60">
      <CardContent className="grid items-center gap-6 p-5 sm:p-6 lg:grid-cols-[auto_1fr]">
        <div className="relative mx-auto size-52 shrink-0 sm:size-60" role="img" aria-label={`${rawPct}% of daily calorie goal`}>
          <svg viewBox="0 0 200 200" className="size-full -rotate-90">
            <circle cx="100" cy="100" r={ringR} fill="none" strokeWidth="15" className="kcalio-ring-track" />
            <circle cx="100" cy="100" r={ringR} fill="none" strokeWidth="15" strokeLinecap="round" strokeDasharray={ringC} strokeDashoffset={ringOffset} className={cn("transition-[stroke-dashoffset] duration-1000 ease-out", rawPct > 100 ? "stroke-rose-500" : rawPct >= 85 ? "stroke-amber-500" : "stroke-lime-500 dark:stroke-lime-400")} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">{formatKcal(consumed)}</span>
            <span className="mt-1 text-sm text-muted-foreground">of {formatKcal(goal)} kcal</span>
            <span className={cn("mt-2 inline-flex rounded-full border px-3 py-1 text-xs font-semibold", statusTone.pill)}>{statusTone.label}</span>
            <span className="mt-1.5 text-xs text-muted-foreground">{rawPct}% of daily goal</span>
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-primary/12 text-primary">
              <Target className="size-5" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-lg font-semibold">Today&apos;s Energy</CardTitle>
              <p className="text-xs text-muted-foreground">Daily calorie budget, updated as you log meals and workouts.</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <div className="rounded-2xl border border-border/60 bg-background/60 p-3 text-center sm:p-4">
              <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Eaten</p>
              <p className="mt-1 text-lg font-bold tabular-nums sm:text-xl">{formatKcal(consumed)}</p>
              <p className="text-[11px] text-muted-foreground">kcal</p>
            </div>
            <div className="rounded-2xl border border-border/60 bg-background/60 p-3 text-center sm:p-4">
              <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Burned</p>
              <p className="mt-1 text-lg font-bold tabular-nums sm:text-xl">{formatKcal(burned)}</p>
              <p className="text-[11px] text-muted-foreground">kcal</p>
            </div>
            <div className="rounded-2xl border border-border/60 bg-background/60 p-3 text-center sm:p-4">
              <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Goal</p>
              <p className="mt-1 text-lg font-bold tabular-nums sm:text-xl">{formatKcal(goal)}</p>
              <p className="text-[11px] text-muted-foreground">kcal</p>
            </div>
          </div>

          <div role="progressbar" aria-label="Daily calorie goal progress" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.round(consumed)} className="h-3 w-full overflow-hidden rounded-full bg-muted">
            <div className={cn("kcalio-progress-animated h-full rounded-full", statusTone.bar)} style={{ width: `${barWidth}%` }} />
          </div>

          {macros && (
            <div className="flex flex-wrap gap-2 text-xs font-medium">
              <span className="rounded-full bg-emerald-500/12 px-3 py-1.5 text-emerald-700 dark:text-emerald-300">Protein {macros.proteinGrams}g</span>
              <span className="rounded-full bg-sky-500/12 px-3 py-1.5 text-sky-700 dark:text-sky-300">Carbs {macros.carbsGrams}g</span>
              <span className="rounded-full bg-violet-500/12 px-3 py-1.5 text-violet-700 dark:text-violet-300">Fat {macros.fatGrams}g</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
