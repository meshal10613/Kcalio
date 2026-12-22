"use client";

import { Target } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
      <Card className="border-border/70 bg-card shadow-xs">
        <CardContent className="p-5 space-y-3">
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

  return (
    <Card className="border-border/70 bg-card shadow-xs">
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Target className="size-4" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold">
                Daily Calorie Budget
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {formatKcal(consumed)} consumed
                {burned > 0 ? ` - ${formatKcal(burned)} burned = ${formatKcal(consumed - burned)} net` : ""}{" "}
                out of {formatKcal(goal)} kcal goal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
                statusTone.pill
              )}
            >
              {statusTone.label}
            </span>
            <span className="text-sm font-semibold tabular-nums text-foreground">
              {rawPct}%
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 pt-1">
        <div
          role="progressbar"
          aria-label="Daily calorie goal progress"
          aria-valuemin={0}
          aria-valuemax={goal}
          aria-valuenow={Math.round(consumed)}
          className="h-3.5 w-full overflow-hidden rounded-full bg-muted"
        >
          <div
            className={cn(
              "h-full rounded-full transition-all duration-500 ease-out",
              statusTone.bar
            )}
            style={{ width: `${barWidth}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-emerald-500" aria-hidden="true" />
              On track (&le;85%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-amber-500" aria-hidden="true" />
              Near target (85–100%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-rose-500" aria-hidden="true" />
              Over limit (&gt;100%)
            </span>
          </div>

          {macros && (
            <div className="flex flex-wrap items-center gap-3 font-medium text-foreground/85">
              <span>Protein: {macros.proteinGrams}g</span>
              <span>Carbs: {macros.carbsGrams}g</span>
              <span>Fat: {macros.fatGrams}g</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
