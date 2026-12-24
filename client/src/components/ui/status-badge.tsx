import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Sparkles,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type SemanticStatusTone =
  | "success"
  | "danger"
  | "warning"
  | "info"
  | "special";

const TONE_CLASSES: Record<SemanticStatusTone, string> = {
  success:
    "border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  danger:
    "border-rose-500/35 bg-rose-500/15 text-rose-700 dark:text-rose-300",
  warning:
    "border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300",
  info: "border-sky-500/35 bg-sky-500/15 text-sky-700 dark:text-sky-300",
  special:
    "border-purple-500/35 bg-purple-500/15 text-purple-700 dark:text-purple-300",
};

const TONE_ICONS: Record<SemanticStatusTone, typeof CheckCircle2> = {
  success: CheckCircle2,
  danger: XCircle,
  warning: Clock,
  info: Info,
  special: Sparkles,
};

export function StatusBadge({
  tone,
  label,
  className,
  warningIcon = false,
}: {
  tone: SemanticStatusTone;
  label: string;
  className?: string;
  warningIcon?: boolean;
}) {
  const Icon =
    tone === "warning" && warningIcon ? AlertTriangle : TONE_ICONS[tone];

  return (
    <Badge
      variant="outline"
      className={cn("inline-flex items-center gap-1 font-medium", TONE_CLASSES[tone], className)}
    >
      <Icon className="size-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </Badge>
  );
}
