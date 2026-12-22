import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

interface TrendBadgeProps {
  label: string;
  direction?: "up" | "down" | "neutral";
  tone?: "positive" | "warning" | "danger" | "neutral";
}

const TONE_STYLE = {
  positive:
    "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  warning:
    "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  danger:
    "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  neutral:
    "border-border bg-muted/70 text-muted-foreground",
};

export function TrendBadge({
  label,
  direction = "neutral",
  tone = "neutral",
}: TrendBadgeProps) {
  const Icon =
    direction === "up"
      ? ArrowUpRight
      : direction === "down"
      ? ArrowDownRight
      : Minus;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        TONE_STYLE[tone]
      )}
    >
      <Icon className="size-3" aria-hidden="true" />
      {label}
    </span>
  );
}
