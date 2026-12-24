import type { ReactNode } from "react";
import { cn } from "cn";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn("kcalio-skeleton rounded-md", className)}
      {...props}
    />
  );
}

function SkeletonRegion({
  label = "Loading content",
  className,
  children,
}: {
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className={className}
    >
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

function SkeletonText({
  lines = 2,
  className,
  lastLineWidth = "w-2/3",
}: {
  lines?: number;
  className?: string;
  lastLineWidth?: string;
}) {
  return (
    <div aria-hidden="true" className={cn("space-y-2", className)}>
      {Array.from({ length: lines }, (_, idx) => (
        <Skeleton
          key={idx}
          className={cn(
            "h-3.5 rounded",
            idx === lines - 1 && lines > 1 ? lastLineWidth : "w-full"
          )}
        />
      ))}
    </div>
  );
}

function SkeletonStatCard({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "rounded-2xl border border-border/70 bg-card p-4 shadow-xs",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="size-8 rounded-xl" />
      </div>
      <Skeleton className="mt-3 h-7 w-28" />
      <Skeleton className="mt-2 h-3 w-36" />
    </div>
  );
}

function SkeletonChart({
  className,
  heightClass = "h-[260px]",
}: {
  className?: string;
  heightClass?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "rounded-2xl border border-border/70 bg-card p-5 shadow-xs",
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-56" />
        </div>
        <Skeleton className="h-7 w-24 rounded-lg" />
      </div>
      <Skeleton className={cn("mt-4 w-full rounded-xl", heightClass)} />
    </div>
  );
}

function SkeletonListRow({
  withMedia = true,
  className,
}: {
  withMedia?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-card/70 p-3",
        className
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {withMedia && <Skeleton className="size-10 shrink-0 rounded-lg" />}
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-4 w-40 max-w-full" />
          <Skeleton className="h-3 w-56 max-w-full" />
        </div>
      </div>
      <Skeleton className="h-7 w-16 shrink-0 rounded-md" />
    </div>
  );
}

function SkeletonTable({
  rows = 5,
  columns = 5,
  className,
}: {
  rows?: number;
  columns?: number;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "overflow-hidden rounded-xl border border-border/70 bg-card",
        className
      )}
    >
      <div
        className="grid gap-3 border-b border-border/70 bg-muted/40 px-4 py-3"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: columns }, (_, c) => (
          <Skeleton key={c} className="h-3.5 w-20" />
        ))}
      </div>
      <div className="divide-y divide-border/60">
        {Array.from({ length: rows }, (_, r) => (
          <div
            key={r}
            className="grid items-center gap-3 px-4 py-3.5"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: columns }, (_, c) => (
              <Skeleton
                key={c}
                className={cn("h-4", c === 0 ? "w-32" : "w-16")}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function SkeletonCardGrid({
  count = 6,
  withMedia = false,
  className,
}: {
  count?: number;
  withMedia?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3",
        className
      )}
    >
      {Array.from({ length: count }, (_, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-border/70 bg-card p-3.5 shadow-xs"
        >
          {withMedia && (
            <Skeleton className="mb-3 aspect-video w-full rounded-xl" />
          )}
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-4 w-14" />
          </div>
          <Skeleton className="mt-2.5 h-4 w-3/4" />
          <Skeleton className="mt-1.5 h-3 w-1/2" />
          <div className="mt-3 flex justify-end">
            <Skeleton className="h-8 w-24 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export {
  Skeleton,
  SkeletonRegion,
  SkeletonText,
  SkeletonStatCard,
  SkeletonChart,
  SkeletonListRow,
  SkeletonTable,
  SkeletonCardGrid,
};
