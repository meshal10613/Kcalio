import { Suspense } from "react";
import type { Metadata } from "next";
import { UserDashboardView } from "@/components/dashboard/UserDashboardView";
import { Skeleton } from "@/components/ui/skeleton";
import { getServerApiJson, getServerAuthUser } from "@/lib/server-api";
import { getTodayDateKey } from "@/lib/utils";
import type { DashboardStatsResponse } from "@/types/dashboard";
import type { MealLogDTO, MealSlotDefinition } from "@/types/meal";

export const metadata: Metadata = {
  title: "Dashboard",
};

async function DashboardServerContent() {
  const user = await getServerAuthUser();
  if (!user || user.role === "ADMIN") {
    return <UserDashboardView />;
  }

  const todayKey = getTodayDateKey(user.timezone);
  const [initialStats, initialMeals] = await Promise.all([
    getServerApiJson<DashboardStatsResponse>(`/api/v1/dashboard/stats?date=${todayKey}`),
    getServerApiJson<{ meals: MealLogDTO[]; slots?: MealSlotDefinition[] }>(
      `/api/v1/meals?date=${todayKey}`
    ),
  ]);

  return (
    <UserDashboardView
      initialDate={todayKey}
      initialStats={initialStats ?? undefined}
      initialMeals={initialMeals ?? undefined}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
          </div>
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      }
    >
      <DashboardServerContent />
    </Suspense>
  );
}
