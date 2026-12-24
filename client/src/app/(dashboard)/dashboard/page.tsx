import { Suspense } from "react";
import type { Metadata } from "next";
import { UserDashboardView } from "@/components/dashboard/UserDashboardView";
import { DashboardSkeleton } from "@/components/skeletons/PageSkeletons";
import { getServerApiJson, getServerAuthUser } from "@/lib/server-api";
import { getTodayDateKey } from "@/lib/utils";
import type { DashboardStatsResponse } from "@/types/dashboard";
import type { MealLogDTO, MealSlotDefinition } from "@/types/meal";
import { Role } from "@/types/enum";

export const metadata: Metadata = {
  title: "Dashboard",
};

async function DashboardServerContent() {
  const user = await getServerAuthUser();
  if (!user || user.role === Role.ADMIN) {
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
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardServerContent />
    </Suspense>
  );
}
