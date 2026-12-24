import {
  Skeleton,
  SkeletonBadgeCard,
  SkeletonCardGrid,
  SkeletonChart,
  SkeletonChartBars,
  SkeletonFilterBar,
  SkeletonFormField,
  SkeletonListRow,
  SkeletonPieChart,
  SkeletonRegion,
  SkeletonStatCard,
  SkeletonTable,
} from "@/components/ui/skeleton";

export function AuthCardSkeleton() {
  return (
    <SkeletonRegion
      label="Loading authentication"
      className="flex min-h-screen items-center justify-center bg-background p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-border/70 bg-card p-6 shadow-xs space-y-5">
        <div className="space-y-2 text-center">
          <Skeleton className="mx-auto h-7 w-40" />
          <Skeleton className="mx-auto h-4 w-56" />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-10 w-full rounded-md" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-10 w-full rounded-md" />
        </div>
        <Skeleton className="h-10 w-full rounded-md" />
      </div>
    </SkeletonRegion>
  );
}

export function AppShellSkeleton() {
  return (
    <SkeletonRegion
      label="Loading workspace"
      className="flex min-h-screen bg-background"
    >
      <aside className="hidden w-64 shrink-0 border-r border-border/70 bg-card/50 p-4 lg:flex lg:flex-col lg:gap-4">
        <Skeleton className="h-8 w-32 rounded-lg" />
        <div className="space-y-2 pt-2">
          {Array.from({ length: 5 }, (_, idx) => (
            <Skeleton key={idx} className="h-9 w-full rounded-lg" />
          ))}
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-border/70 px-4 lg:px-6">
          <Skeleton className="h-5 w-36" />
          <div className="flex items-center gap-2">
            <Skeleton className="size-8 rounded-full" />
            <Skeleton className="size-8 rounded-full" />
          </div>
        </header>
        <main className="flex-1 p-4 lg:p-6">
          <DashboardSkeleton />
        </main>
      </div>
    </SkeletonRegion>
  );
}

export function OnboardingSkeleton() {
  return (
    <SkeletonRegion
      label="Loading onboarding"
      className="mx-auto max-w-2xl space-y-6 py-6"
    >
      <div className="flex items-center justify-between gap-2">
        {Array.from({ length: 4 }, (_, idx) => (
          <Skeleton key={idx} className="h-2.5 flex-1 rounded-full" />
        ))}
      </div>
      <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs space-y-5">
        <div className="space-y-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Skeleton className="h-10 w-full rounded-md" />
          <Skeleton className="h-10 w-full rounded-md" />
          <Skeleton className="h-10 w-full rounded-md" />
          <Skeleton className="h-10 w-full rounded-md" />
        </div>
        <div className="flex justify-between pt-2">
          <Skeleton className="h-9 w-24 rounded-md" />
          <Skeleton className="h-9 w-28 rounded-md" />
        </div>
      </div>
    </SkeletonRegion>
  );
}

export function DashboardSkeleton() {
  return (
    <SkeletonRegion label="Loading dashboard" className="space-y-6">
      {/* Date header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-5 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-7 w-60" />
          <Skeleton className="h-3.5 w-44" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-9 w-48 rounded-lg" />
          <Skeleton className="h-9 w-16 rounded-full" />
          <Skeleton className="h-9 w-24 rounded-full" />
        </div>
      </div>

      {/* 4 stat cards (1/2/4 columns) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SkeletonStatCard />
        <SkeletonStatCard />
        <SkeletonStatCard />
        <SkeletonStatCard />
      </div>

      {/* Goal progress bar */}
      <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-4 w-24" />
        </div>
        <Skeleton className="h-3.5 w-full rounded-full" />
      </div>

      {/* 3 streak cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SkeletonStatCard />
        <SkeletonStatCard />
        <SkeletonStatCard />
      </div>

      {/* 2 link cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SkeletonListRow />
        <SkeletonListRow />
      </div>

      {/* Charts at 7 + 5 + 12 columns */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <SkeletonChart className="lg:col-span-7" heightClass="h-[260px]" />
        <SkeletonChart className="lg:col-span-5" heightClass="h-[260px]" />
        <SkeletonChart className="lg:col-span-12" heightClass="h-[220px]" />
      </div>

      {/* Simulator */}
      <Skeleton className="h-52 w-full rounded-2xl" />

      {/* 8 slot rows */}
      <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-2.5">
        <Skeleton className="h-5 w-48" />
        {Array.from({ length: 8 }, (_, idx) => (
          <SkeletonListRow key={idx} withMedia={false} />
        ))}
      </div>
    </SkeletonRegion>
  );
}

export function BodyMetricsSkeleton() {
  return (
    <SkeletonRegion label="Loading body metrics" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-7 w-56" />
        </div>
        <Skeleton className="h-9 w-56 rounded-lg" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SkeletonStatCard />
        <SkeletonStatCard />
        <SkeletonStatCard />
        <SkeletonStatCard />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs space-y-4 lg:col-span-4">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-10 w-full rounded-md" />
          <Skeleton className="h-10 w-full rounded-md" />
          <Skeleton className="h-10 w-full rounded-md" />
          <Skeleton className="h-9 w-full rounded-md" />
        </div>
        <div className="space-y-4 lg:col-span-8">
          <SkeletonChart heightClass="h-[250px]" />
        </div>
      </div>

      <SkeletonTable rows={5} columns={5} />
    </SkeletonRegion>
  );
}

export function WorkoutsSkeleton() {
  return (
    <SkeletonRegion label="Loading workouts" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-7 w-52" />
        </div>
        <Skeleton className="h-9 w-52 rounded-xl" />
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-border/70 bg-card p-5 sm:grid-cols-3">
        <SkeletonListRow />
        <SkeletonListRow />
        <SkeletonListRow />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SkeletonListRow />
        <SkeletonListRow />
      </div>

      <div className="rounded-2xl border border-border/70 bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Skeleton className="h-9 w-48 rounded-lg" />
          <Skeleton className="h-8 w-56 rounded-md" />
        </div>
        <SkeletonCardGrid count={6} withMedia />
      </div>

      <div className="rounded-2xl border border-border/70 bg-card p-5 space-y-3">
        <Skeleton className="h-5 w-44" />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-7">
          {Array.from({ length: 7 }, (_, idx) => (
            <Skeleton key={idx} className="h-24 rounded-xl" />
          ))}
        </div>
      </div>
    </SkeletonRegion>
  );
}

export function ProfileSkeleton() {
  return (
    <SkeletonRegion label="Loading profile" className="space-y-6">
      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-border/70 bg-card p-5">
        <Skeleton className="size-16 rounded-2xl" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-44" />
          <Skeleton className="h-4 w-56" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-border/70 bg-card p-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, idx) => (
          <Skeleton key={idx} className="h-10 w-full rounded-md" />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Skeleton className="h-48 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, idx) => (
          <Skeleton key={idx} className="h-28 rounded-2xl" />
        ))}
      </div>
    </SkeletonRegion>
  );
}

export function AdminMonitorSkeleton() {
  return (
    <SkeletonRegion label="Loading admin monitor" className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-7 w-56" />
        </div>
        <Skeleton className="h-9 w-28 rounded-md" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SkeletonStatCard />
        <SkeletonStatCard />
        <SkeletonStatCard />
        <SkeletonStatCard />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <SkeletonChart heightClass="h-[260px]" />
        <SkeletonChart heightClass="h-[260px]" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Skeleton className="h-56 rounded-2xl" />
        <Skeleton className="h-56 rounded-2xl" />
      </div>
    </SkeletonRegion>
  );
}

export function AdminUsersSkeleton() {
  return (
    <SkeletonRegion label="Loading admin users" className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-7 w-64" />
        </div>
        <Skeleton className="h-9 w-28 rounded-md" />
      </div>
      <Skeleton className="h-9 w-64 rounded-lg" />
      <SkeletonTable rows={6} columns={6} />
    </SkeletonRegion>
  );
}

export function AdminFoodsSkeleton() {
  return (
    <SkeletonRegion label="Loading admin foods" className="space-y-4">
      <div className="rounded-2xl border border-border/70 bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-9 w-60 rounded-md" />
        </div>
        <div className="space-y-2.5">
          {Array.from({ length: 6 }, (_, idx) => (
            <SkeletonListRow key={idx} />
          ))}
        </div>
      </div>
    </SkeletonRegion>
  );
}

export function AdminExercisesSkeleton() {
  return (
    <SkeletonRegion label="Loading admin exercises" className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-7 w-64" />
        </div>
        <Skeleton className="h-9 w-36 rounded-full" />
      </div>
      <div className="rounded-3xl border border-border/70 bg-card p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-9 w-40 rounded-lg" />
          <Skeleton className="h-8 w-52 rounded-md" />
        </div>
        <SkeletonCardGrid count={6} />
      </div>
    </SkeletonRegion>
  );
}

export function AdminSettingsSkeleton() {
  return (
    <SkeletonRegion label="Loading admin settings" className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {Array.from({ length: 6 }, (_, idx) => (
          <SkeletonListRow key={idx} withMedia={false} />
        ))}
      </div>
      <div className="rounded-2xl border border-border/70 bg-card p-5 space-y-4">
        <Skeleton className="h-5 w-40" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Skeleton className="h-10 w-full rounded-md" />
          <Skeleton className="h-10 w-full rounded-md" />
        </div>
        <Skeleton className="h-9 w-32 rounded-md" />
      </div>
    </SkeletonRegion>
  );
}

export function PublicProfileSkeleton() {
  return (
    <SkeletonRegion
      label="Loading public profile"
      className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6"
    >
      <div className="rounded-2xl border border-border/70 bg-card p-6 space-y-4">
        <div className="flex items-center gap-4">
          <Skeleton className="size-16 rounded-2xl" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-28" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <SkeletonStatCard />
          <SkeletonStatCard />
          <SkeletonStatCard />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SkeletonStatCard />
        <SkeletonStatCard />
        <SkeletonStatCard />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, idx) => (
          <Skeleton key={idx} className="h-28 rounded-2xl" />
        ))}
      </div>
    </SkeletonRegion>
  );
}

export function LoginSkeleton() {
  return (
    <SkeletonRegion label="Loading sign in form" className="mx-auto w-full max-w-md">
      <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs space-y-5">
        <div className="space-y-2 text-center">
          <Skeleton className="mx-auto size-11 rounded-xl" />
          <Skeleton className="mx-auto h-6 w-40" />
          <Skeleton className="mx-auto h-3.5 w-56" />
        </div>
        <div className="space-y-4">
          <SkeletonFormField />
          <SkeletonFormField />
          <div className="flex justify-end">
            <Skeleton className="h-3.5 w-28" />
          </div>
          <Skeleton className="h-10 w-full rounded-md" />
        </div>
        <Skeleton className="mx-auto h-3.5 w-48" />
      </div>
    </SkeletonRegion>
  );
}

export function RegisterSkeleton() {
  return (
    <SkeletonRegion label="Loading registration form" className="mx-auto w-full max-w-md">
      <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs space-y-5">
        <div className="space-y-2 text-center">
          <Skeleton className="mx-auto size-11 rounded-xl" />
          <Skeleton className="mx-auto h-6 w-44" />
          <Skeleton className="mx-auto h-3.5 w-60" />
        </div>
        <div className="space-y-4">
          <SkeletonFormField />
          <SkeletonFormField />
          <SkeletonFormField />
          <SkeletonFormField />
          <Skeleton className="h-10 w-full rounded-md" />
        </div>
        <Skeleton className="mx-auto h-3.5 w-44" />
      </div>
    </SkeletonRegion>
  );
}

export function VerifyOtpSkeleton() {
  return (
    <SkeletonRegion label="Loading OTP verification" className="mx-auto w-full max-w-md">
      <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs space-y-5">
        <div className="space-y-2 text-center">
          <Skeleton className="mx-auto size-11 rounded-xl" />
          <Skeleton className="mx-auto h-6 w-48" />
          <Skeleton className="mx-auto h-3.5 w-64" />
        </div>
        <div className="grid grid-cols-6 gap-2 py-2">
          {Array.from({ length: 6 }, (_, idx) => (
            <Skeleton key={idx} className="h-12 w-full rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-10 w-full rounded-md" />
        <Skeleton className="mx-auto h-3.5 w-36" />
      </div>
    </SkeletonRegion>
  );
}

export function ResetPasswordSkeleton() {
  return (
    <SkeletonRegion label="Loading password reset form" className="mx-auto w-full max-w-md">
      <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-xs space-y-5">
        <div className="space-y-2 text-center">
          <Skeleton className="mx-auto size-11 rounded-xl" />
          <Skeleton className="mx-auto h-6 w-44" />
          <Skeleton className="mx-auto h-3.5 w-56" />
        </div>
        <div className="space-y-4">
          <SkeletonFormField />
          <SkeletonFormField />
          <Skeleton className="h-10 w-full rounded-md" />
        </div>
      </div>
    </SkeletonRegion>
  );
}

export function AdminBadgesSkeleton() {
  return (
    <SkeletonRegion label="Loading milestone badges" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-10 w-28 rounded-md" />
      </div>
      <div className="rounded-md border border-border/70 bg-card p-5 space-y-4">
        <div className="space-y-1.5">
          <Skeleton className="h-5 w-60" />
          <Skeleton className="h-3.5 w-80" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
          {Array.from({ length: 16 }, (_, idx) => (
            <SkeletonBadgeCard key={idx} />
          ))}
        </div>
      </div>
    </SkeletonRegion>
  );
}

export function AdminCategoriesSkeleton() {
  return (
    <SkeletonRegion label="Loading food categories" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-28 rounded-md" />
          <Skeleton className="h-9 w-32 rounded-md" />
        </div>
      </div>
      <SkeletonTable rows={6} columns={6} />
    </SkeletonRegion>
  );
}

export function CategoriesShowcaseSkeleton() {
  return (
    <SkeletonRegion label="Loading food categories showcase" className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-3.5 w-32" />
        <Skeleton className="h-7 w-52" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, idx) => (
          <div
            key={idx}
            className="flex items-center justify-between rounded-xl border border-border/70 bg-card p-4"
          >
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-44" />
            </div>
            <Skeleton className="h-6 w-12 rounded-full" />
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-border/70 bg-card p-5 space-y-4">
        <Skeleton className="h-5 w-44" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, idx) => (
            <div
              key={idx}
              className="flex items-center gap-3 rounded-xl border border-border/60 p-3"
            >
              <Skeleton className="size-12 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-40" />
                <Skeleton className="h-4 w-20 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </SkeletonRegion>
  );
}

export function AdminRequestsSkeleton() {
  return (
    <SkeletonRegion label="Loading food requests" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-7 w-48" />
        </div>
        <SkeletonFilterBar pills={3} />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-border/70 bg-card p-4 space-y-3"
          >
            <div className="flex items-start gap-3">
              <Skeleton className="size-14 shrink-0 rounded-xl" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-3 w-52" />
              </div>
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Skeleton className="h-8 w-20 rounded-md" />
              <Skeleton className="h-8 w-20 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </SkeletonRegion>
  );
}

export function StreaksPanelSkeleton() {
  return (
    <SkeletonRegion label="Loading streaks" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {Array.from({ length: 3 }, (_, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-border/70 bg-card p-4 shadow-xs space-y-3"
        >
          <div className="flex items-center justify-between">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="size-7 rounded-lg" />
          </div>
          <Skeleton className="h-7 w-20" />
          <Skeleton className="h-5 w-24 rounded-full" />
        </div>
      ))}
    </SkeletonRegion>
  );
}

export function DashboardChartsSkeleton() {
  return (
    <SkeletonRegion label="Loading nutrition charts" className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-border/70 bg-card p-5 lg:col-span-7 space-y-3">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-3 w-60" />
          </div>
          <SkeletonChartBars bars={7} />
        </div>
        <div className="rounded-2xl border border-border/70 bg-card p-5 lg:col-span-5 space-y-3">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-52" />
          </div>
          <SkeletonPieChart />
        </div>
      </div>
      <div className="rounded-2xl border border-border/70 bg-card p-5 space-y-3">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-3 w-64" />
        </div>
        <SkeletonChartBars bars={7} className="h-44" />
      </div>
    </SkeletonRegion>
  );
}

export function CalorieSimulatorSkeleton() {
  return (
    <SkeletonRegion label="Loading calorie simulator">
      <div className="rounded-2xl border border-border/70 bg-card p-5 space-y-4">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-3 w-64" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SkeletonFormField />
          <SkeletonFormField />
        </div>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 4 }, (_, idx) => (
            <Skeleton key={idx} className="h-8 w-24 rounded-full" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }, (_, idx) => (
            <Skeleton key={idx} className="h-14 rounded-xl" />
          ))}
        </div>
      </div>
    </SkeletonRegion>
  );
}

export function WorkoutCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="rounded-xl border border-border/70 bg-card p-3.5 space-y-3"
    >
      <Skeleton className="aspect-video w-full rounded-lg" />
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1.5">
          <Skeleton className="size-5 rounded" />
          <Skeleton className="size-5 rounded" />
          <Skeleton className="size-5 rounded" />
        </div>
        <Skeleton className="h-6 w-16 rounded-full" />
      </div>
    </div>
  );
}

export function BodyMetricsChartSkeleton() {
  return (
    <SkeletonRegion label="Loading body metrics chart" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <Skeleton className="h-7 w-12 rounded-full" />
          <Skeleton className="h-7 w-12 rounded-full" />
          <Skeleton className="h-7 w-12 rounded-full" />
        </div>
        <Skeleton className="h-4 w-28" />
      </div>
      <SkeletonChartBars bars={8} className="h-56" />
    </SkeletonRegion>
  );
}
