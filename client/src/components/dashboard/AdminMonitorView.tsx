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
    <SkeletonRegion label="Loading monitor charts" className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="border-border/70 bg-card shadow-xs lg:col-span-2">
          <CardHeader className="space-y-2">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-3.5 w-64" />
          </CardHeader>
          <CardContent className="h-72">
            <Skeleton className="h-full w-full rounded-xl" />
          </CardContent>
        </Card>
        <Card className="border-border/70 bg-card shadow-xs">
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
        <Card className="border-border/70 bg-card shadow-xs">
          <CardHeader className="space-y-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3.5 w-52" />
          </CardHeader>
          <CardContent className="flex h-64 items-center justify-center">
            <Skeleton className="size-36 rounded-full" />
          </CardContent>
        </Card>
        <Card className="border-border/70 bg-card shadow-xs">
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            {t("admin.monitor.eyebrow")}
          </p>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-foreground">
            <ShieldCheck className="size-6 text-primary" aria-hidden="true" />
            {t("admin.monitor.title")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t("admin.monitor.subtitle")}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isFetching}
            onClick={() => refetch()}
            className="gap-1.5"
          >
            <RefreshCw
              className={cn("size-4", isFetching && "animate-spin")}
              aria-hidden="true"
            />
            {t("admin.monitor.refresh")}
          </Button>
          <Button asChild size="sm" className="gap-1.5">
            <Link href="/dashboard/admin">
              Manage Users &amp; Foods
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} className="border-border/70 bg-card shadow-xs">
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {kpi.label}
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold text-foreground">
                    {kpi.value}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {kpi.sub}
                  </p>
                </div>
                <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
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
