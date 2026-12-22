import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "emerald" | "sky" | "amber" | "violet" | "rose";

const TONE_CLASSES: Record<Tone, string> = {
  emerald:
    "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20",
  sky: "bg-sky-500/12 text-sky-600 dark:text-sky-400 ring-sky-500/20",
  amber:
    "bg-amber-500/12 text-amber-600 dark:text-amber-400 ring-amber-500/20",
  violet:
    "bg-violet-500/12 text-violet-600 dark:text-violet-400 ring-violet-500/20",
  rose: "bg-rose-500/12 text-rose-600 dark:text-rose-400 ring-rose-500/20",
};

interface MetricIconProps {
  icon: LucideIcon;
  tone?: Tone;
  className?: string;
}

export function MetricIcon({
  icon: Icon,
  tone = "emerald",
  className,
}: MetricIconProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-xl ring-1",
        TONE_CLASSES[tone],
        className
      )}
    >
      <Icon className="size-5" />
    </div>
  );
}
