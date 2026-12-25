import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AnimatedCounter } from "@/components/dashboard/AnimatedCounter";
import { MetricIcon } from "@/components/dashboard/stats/MetricIcon";
import { TrendBadge } from "@/components/dashboard/stats/TrendBadge";
import { cn } from "@/lib/utils";

interface StatsCardProps {
  title: string;
  value: number;
  suffix?: string;
  subtitle: string;
  icon: LucideIcon;
  tone?: "emerald" | "sky" | "amber" | "violet" | "rose";
  badge?: {
    label: string;
    direction?: "up" | "down" | "neutral";
    tone?: "positive" | "warning" | "danger" | "neutral";
  };
  isLoading?: boolean;
  className?: string;
}

export function StatsCard({
  title,
  value,
  suffix = " kcal",
  subtitle,
  icon,
  tone = "emerald",
  badge,
  isLoading = false,
  className,
}: StatsCardProps) {
  if (isLoading) {
    return (
      <Card className={cn("border-border/60 bg-card kcalio-hover-lift", className)}>
        <CardContent className="p-5">
          <div className="flex items-start justify-between">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="size-10 rounded-xl" />
          </div>
          <Skeleton className="mt-3 h-8 w-32" />
          <Skeleton className="mt-3 h-4 w-40" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className={cn(
        "border-border/60 bg-card kcalio-hover-lift transition-colors hover:border-border",
        className
      )}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              {title}
            </p>
            <div className="mt-2 flex items-baseline gap-1.5">
              <AnimatedCounter
                value={value}
                suffix={suffix}
                className="text-2xl font-bold tracking-tight text-foreground sm:text-[26px]"
              />
            </div>
          </div>
          <MetricIcon icon={icon} tone={tone} />
        </div>

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">{subtitle}</p>
          {badge && (
            <TrendBadge
              label={badge.label}
              direction={badge.direction}
              tone={badge.tone}
            />
          )}
        </div>
      </CardContent>
    </Card>
  );
}
