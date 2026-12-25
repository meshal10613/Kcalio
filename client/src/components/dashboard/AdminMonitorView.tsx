"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Activity,
  Dumbbell,
  RefreshCw,
  ShieldCheck,
  Users,
  UtensilsCrossed,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import { AdminMonitorSkeleton } from "@/components/skeletons/PageSkeletons";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/i18n/I18nProvider";
import { useGetAdminMonitorStatsQuery } from "@/store/api/authApi";

function AdminMonitorChartsSkeleton() {
  return (
    <SkeletonRegion label="Loading monitor charts" className="min-w-0 space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="kcalio-card-enter kcalio-hover-lift min-w-0 rounded-3xl border border-border/70 bg-card text-card-foreground shadow-[0_18px_45px_-24px_rgb(6_78_59/0.28)] dark:shadow-[0_18px_45px_-20px_rgb(163_230_53/0.16)] lg:col-span-2">
          <CardHeader className="space-y-2">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-3.5 w-64" />
          </CardHeader>
          <CardContent className="h-72">
            <Skeleton className="h-full w-full rounded-xl" />
          </CardContent>
        </Card>
        <Card className="kcalio-card-enter kcalio-hover-lift min-w-0 rounded-3xl border border-border/70 bg-card text-card-foreground shadow-[0_18px_45px_-24px_rgb(6_78_59/0.28)] dark:shadow-[0_18px_45px_-20px_rgb(163_230_53/0.16)]">
          <CardHeader className="space-y-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3.5 w-52" />
          </CardHeader>
          <CardContent className="flex h-72 items-center justify-center">
            <Skeleton className="size-40 rounded-full" />
          </CardContent>
        </Card>
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="kcalio-card-enter kcalio-hover-lift min-w-0 rounded-3xl border border-border/70 bg-card text-card-foreground shadow-[0_18px_45px_-24px_rgb(6_78_59/0.28)] dark:shadow-[0_18px_45px_-20px_rgb(163_230_53/0.16)]">
          <CardHeader className="space-y-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3.5 w-52" />
          </CardHeader>
          <CardContent className="flex h-64 items-center justify-center">
            <Skeleton className="size-36 rounded-full" />
          </CardContent>
        </Card>
        <Card className="kcalio-card-enter kcalio-hover-lift min-w-0 rounded-3xl border border-border/70 bg-card text-card-foreground shadow-[0_18px_45px_-24px_rgb(6_78_59/0.28)] dark:shadow-[0_18px_45px_-20px_rgb(163_230_53/0.16)]">
          <CardHeader className="space-y-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-3.5 w-56" />
          </CardHeader>
          <CardContent className="h-64">
            <Skeleton className="h-full w-full rounded-xl" />
          </CardContent>
        </Card>
      </div>
    </SkeletonRegion>
  );
}

const AdminMonitorCharts = dynamic(
  () =>
    import("@/components/dashboard/AdminMonitorCharts").then(
      (mod) => mod.AdminMonitorCharts
    ),
  {
    ssr: false,
    loading: () => <AdminMonitorChartsSkeleton />,
  }
);

export function AdminMonitorView() {
  const { t } = useTranslation();
  const { data, isLoading, isFetching, isError, refetch } =
    useGetAdminMonitorStatsQuery();

  if (isError) {
    return (
      <QueryErrorState
        title="Unable to load monitor metrics"
        message="Could not fetch platform statistics. Please retry."
        onRetry={() => void refetch()}
      />
    );
  }

  if (isLoading || !data) {
    return <AdminMonitorSkeleton />;
  }

  const kpis = [
    {
      label: t("admin.monitor.totalUsers"),
      value: data.overview.totalUsers,
      sub: `${data.overview.activeUsers} active · ${data.overview.pendingUsers} pending`,
      icon: Users,
    },
    {
      label: t("admin.monitor.globalFoods"),
      value: data.overview.totalGlobalFoods,
      sub: `${data.overview.pendingFoodRequests} pending review`,
      icon: UtensilsCrossed,
    },
    {
      label: t("admin.monitor.workoutCatalog"),
      value: data.overview.totalExercises,
      sub: `${data.overview.totalWorkoutsCompletedToday} completed today`,
      icon: Dumbbell,
    },
    {
      label: t("admin.monitor.mealsToday"),
      value: data.overview.totalMealsLoggedToday,
      sub: "Across all active users",
      icon: Activity,
    },
  ];

  return (
    <div className="kcalio-page-enter w-full min-w-0 space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 sm:items-center">
        <div>
          <p className="inline-flex w-fit items-center rounded-full bg-lime-400/25 px-3 py-1 text-[11px] font-bold tracking-wider text-emerald-800 uppercase dark:bg-lime-400/15 dark:text-lime-300">
            {t("admin.monitor.eyebrow")}
          </p>
          <h1 className="mt-2 flex flex-wrap items-center gap-2 text-2xl font-bold tracking-tight text-balance text-foreground sm:text-3xl">
            <ShieldCheck className="size-8 shrink-0 rounded-2xl bg-lime-400/25 p-1.5 text-emerald-700 dark:text-lime-300" aria-hidden="true" />
            {t("admin.monitor.title")}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-pretty text-muted-foreground">
            {t("admin.monitor.subtitle")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isFetching}
            onClick={() => refetch()}
            className="min-h-11 gap-1.5 rounded-full border-border bg-card px-4 text-foreground hover:bg-accent hover:text-accent-foreground"
          >
            <RefreshCw
              className={cn("size-4", isFetching && "animate-spin")}
              aria-hidden="true"
            />
            {t("admin.monitor.refresh")}
          </Button>
          <Button asChild size="sm" className="min-h-11 gap-1.5 rounded-full bg-lime-400 px-5 font-semibold text-emerald-950 shadow-[0_10px_24px_-10px_rgb(163_230_53/0.9)] hover:bg-lime-300 focus-visible:ring-lime-400/60">
            <Link href="/dashboard/admin">
              Manage Users &amp; Foods
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi, index) => {
          const Icon = kpi.icon;
          return (
            <Card
              key={kpi.label}
              className="kcalio-card-enter kcalio-hover-lift min-w-0 rounded-3xl border border-border/70 bg-card text-card-foreground shadow-[0_18px_45px_-24px_rgb(6_78_59/0.28)] dark:shadow-[0_18px_45px_-20px_rgb(163_230_53/0.16)]"
              style={{ animationDelay: `${index * 70}ms` }}
            >
              <CardContent className="flex items-start justify-between gap-3 p-5">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                    {kpi.label}
                  </p>
                  <p className="mt-1.5 font-mono text-3xl font-bold tracking-tight text-foreground">
                    {kpi.value}
                  </p>
                  <p className="mt-1 text-xs text-pretty text-muted-foreground">
                    {kpi.sub}
                  </p>
                </div>
                <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-lime-400/25 text-emerald-700 dark:bg-lime-400/15 dark:text-lime-300">
                  <Icon className="size-5" aria-hidden="true" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <AdminMonitorCharts data={data} />
    </div>
  );
}
