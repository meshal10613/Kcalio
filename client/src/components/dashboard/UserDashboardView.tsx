"use client";

import { Suspense, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useStore } from "react-redux";
import {
  Activity,
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Edit3,
  Flame,
  Plus,
  Trash2,
  Utensils,
} from "lucide-react";
import { toast } from "sonner";
import { PersonalizedPlanCard } from "@/components/dashboard/PersonalizedPlanCard";
import { DailyGoalProgressBar } from "@/components/dashboard/DailyGoalProgressBar";
import { FoodImage } from "@/components/dashboard/FoodImage";
import type { MealModalPrefill } from "@/components/dashboard/MealEntryModal";
import { StatsGrid } from "@/components/dashboard/stats/StatsGrid";
import { useTranslation } from "@/i18n/I18nProvider";
import { Role } from "@/types/enum";

const StreaksPanel = dynamic(
  () =>
    import("@/components/dashboard/StreaksPanel").then((m) => m.StreaksPanel),
  { ssr: false, loading: () => <Skeleton className="h-32 w-full rounded-2xl" /> }
);
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  calculateBmi,
  COOKING_STYLE_META,
  cn,
  formatKcal,
  getCurrentSlotKey,
  getTodayDateKey,
  parseCalendarDate,
  toDateKey,
} from "@/lib/utils";
import { useAppSelector, type AppDispatch, type RootState } from "@/store";
import { dashboardApi, useGetDashboardStatsQuery } from "@/store/api/dashboardApi";
import {
  mealsApi,
  useAddMealMutation,
  useDeleteMealMutation,
  useGetFoodsQuery,
  useGetMealSlotsQuery,
  useGetMealsQuery,
} from "@/store/api/mealsApi";
import type { DashboardStatsResponse } from "@/types/dashboard";
import type { MealPeriod } from "@/types/enum";
import type { MealLogDTO, MealSlotDefinition } from "@/types/meal";

const DashboardCharts = dynamic(
  () =>
    import("@/components/dashboard/DashboardCharts").then(
      (mod) => mod.DashboardCharts
    ),
  {
    ssr: false,
    loading: () => <Skeleton className="h-85 w-full rounded-2xl" />,
  }
);

const InteractiveCalorieSimulator = dynamic(
  () =>
    import("@/components/dashboard/InteractiveCalorieSimulator").then(
      (mod) => mod.InteractiveCalorieSimulator
    ),
  {
    loading: () => <Skeleton className="h-65 w-full rounded-2xl" />,
  }
);

const MealEntryModal = dynamic(
  () =>
    import("@/components/dashboard/MealEntryModal").then(
      (mod) => mod.MealEntryModal
    ),
  { ssr: false }
);

const AdminMonitorView = dynamic(
  () =>
    import("@/components/dashboard/AdminMonitorView").then(
      (mod) => mod.AdminMonitorView
    ),
  { ssr: false }
);

function shiftDateKeyLocal(dateKey: string, delta: number): string {
  const d = parseCalendarDate(dateKey);
  d.setUTCDate(d.getUTCDate() + delta);
  return toDateKey(d);
}

export interface UserDashboardViewProps {
  initialDate?: string;
  initialStats?: DashboardStatsResponse;
  initialMeals?: { meals: MealLogDTO[]; slots?: MealSlotDefinition[] };
}

export function UserDashboardView(props: UserDashboardViewProps = {}) {
  const user = useAppSelector((state) => state.user.user);
  if (user?.role === Role.ADMIN) {
    return <AdminMonitorView />;
  }
  return <UserDashboardContent {...props} />;
}

function UserDashboardContent({
  initialDate,
  initialStats,
  initialMeals,
}: UserDashboardViewProps) {
  const { t } = useTranslation();
  const user = useAppSelector((state) => state.user.user);
  const store = useStore<RootState>();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlDateParam = searchParams.get("date");
  const validUrlDate =
    urlDateParam && /^\d{4}-\d{2}-\d{2}$/.test(urlDateParam)
      ? urlDateParam
      : null;

  useState(() => {
    if (initialDate) {
      const appDispatch = store.dispatch as AppDispatch;
      if (initialStats) {
        appDispatch(
          dashboardApi.util.upsertQueryData(
            "getDashboardStats",
            { date: initialDate },
            initialStats
          )
        );
      }
      if (initialMeals) {
        appDispatch(
          mealsApi.util.upsertQueryData(
            "getMeals",
            { date: initialDate },
            initialMeals
          )
        );
      }
    }
    return true;
  });

  const [selectedDate, setSelectedDate] = useState<string>(
    () => validUrlDate ?? initialDate ?? getTodayDateKey(user?.timezone)
  );

  function updateSelectedDate(nextDateOrUpdater: string | ((prev: string) => string)) {
    setSelectedDate((prev) => {
      const next =
        typeof nextDateOrUpdater === "function"
          ? nextDateOrUpdater(prev)
          : nextDateOrUpdater;
      if (next !== prev) {
        const params = new URLSearchParams(searchParams.toString());
        params.set("date", next);
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
      }
      return next;
    });
  }
  const [periodFilter, setPeriodFilter] = useState<"ALL" | MealPeriod>("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMeal, setEditingMeal] = useState<MealLogDTO | null>(null);
  const [modalPrefill, setModalPrefill] = useState<MealModalPrefill | null>(
    null
  );
  const [mealPendingDelete, setMealPendingDelete] = useState<MealLogDTO | null>(
    null
  );

  const {
    data: stats,
    isLoading: isStatsLoading,
    isError: isStatsError,
    refetch: refetchStats,
  } = useGetDashboardStatsQuery({
    date: selectedDate,
  });
  const {
    data: mealsData,
    isLoading: isMealsLoading,
    isError: isMealsError,
    refetch: refetchMeals,
  } = useGetMealsQuery({
    date: selectedDate,
  });
  const { data: foodsData } = useGetFoodsQuery();
  const { data: slotsData } = useGetMealSlotsQuery();
  const [addMeal] = useAddMealMutation();
  const [deleteMeal, { isLoading: isDeleting }] = useDeleteMealMutation();

  const foods = foodsData?.foods ?? [];
  const slots = stats?.slots ?? slotsData?.slots ?? [];
  const allMeals = mealsData?.meals ?? [];

  const quickAddFoods = useMemo(() => {
    const mealList = mealsData?.meals ?? [];
    const foodList = foodsData?.foods ?? [];
    const seen = new Set<string>();
    const list: typeof foodList = [];
    for (const m of mealList) {
      if (!m.foodItemId || seen.has(m.foodItemId)) continue;
      const matched = foodList.find((f) => f.id === m.foodItemId);
      if (matched) {
        seen.add(matched.id);
        list.push(matched);
      }
      if (list.length >= 4) break;
    }
    for (const f of foodList) {
      if (list.length >= 4) break;
      if (!seen.has(f.id)) {
        seen.add(f.id);
        list.push(f);
      }
    }
    return list;
  }, [mealsData?.meals, foodsData?.foods]);
  const isTodaySelected = selectedDate === getTodayDateKey(user?.timezone);
  const currentSlotKey = getCurrentSlotKey(slots, user?.timezone);
  const filteredMeals =
    periodFilter === "ALL"
      ? allMeals
      : allMeals.filter((m) => (m.slot ?? m.period) === periodFilter);

  const dailyGoal = stats?.dailyCalorieGoal ?? user?.dailyCalorieGoal ?? 2000;
  const totalKcal = stats?.totalKcal ?? 0;
  const burnedToday = stats?.caloriesBurnedToday ?? 0;
  const completedWorkouts = stats?.completedWorkoutsCount ?? 0;
  const plannedWorkouts = stats?.plannedWorkoutsCount ?? 0;
  const userBmi = calculateBmi(user?.weight ?? null, user?.height ?? null);

  const formattedDateHeading = parseCalendarDate(selectedDate).toLocaleDateString(
    "en-US",
    {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }
  );

  function openAddModal(prefill?: MealModalPrefill) {
    setEditingMeal(null);
    setModalPrefill(prefill ?? null);
    setModalOpen(true);
  }

  function openEditModal(meal: MealLogDTO) {
    setModalPrefill(null);
    setEditingMeal(meal);
    setModalOpen(true);
  }

  async function confirmDeleteMeal() {
    if (!mealPendingDelete) return;
    const deleted = mealPendingDelete;
    try {
      await deleteMeal(deleted.id).unwrap();
      setMealPendingDelete(null);
      toast.success(`Removed "${deleted.foodName}" from log.`, {
        action: deleted.foodItemId
          ? {
              label: "Undo",
              onClick: () => {
                void addMeal({
                  date: deleted.date,
                  period: deleted.slot ?? deleted.period,
                  foodItemId: deleted.foodItemId!,
                  grams: deleted.grams,
                  cookingStyle: deleted.cookingStyle,
                  notes: deleted.notes ?? undefined,
                })
                  .unwrap()
                  .then(() => toast.success(`Restored "${deleted.foodName}".`))
                  .catch(() => toast.error("Could not restore meal."));
              },
            }
          : undefined,
      });
    } catch (err: unknown) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ||
        "Failed to remove meal entry.";
      toast.error(msg);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Date Controls */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-5 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            {t("dash.eyebrow")}
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-foreground">
            {user?.name ? `${user.name}'s ${t("dash.titleDefault")}` : t("dash.titleDefault")}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarDays className="size-3.5" aria-hidden="true" />
            {formattedDateHeading}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-border bg-background p-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Previous day"
              onClick={() =>
                updateSelectedDate((prev) => shiftDateKeyLocal(prev, -1))
              }
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </Button>

            <Input
              aria-label="Select log date"
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) updateSelectedDate(e.target.value);
              }}
              className="h-8 w-35.5 border-0 bg-transparent px-2 text-xs font-medium shadow-none focus-visible:ring-0"
            />

            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Next day"
              onClick={() =>
                updateSelectedDate((prev) => shiftDateKeyLocal(prev, 1))
              }
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-full"
            onClick={() => updateSelectedDate(getTodayDateKey(user?.timezone))}
          >
            {t("common.today")}
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={() => openAddModal()}
            className="gap-1.5 rounded-full px-4 font-medium shadow-xs"
          >
            <Plus className="size-4" aria-hidden="true" />
            {t("dash.logMeal")}
          </Button>
        </div>
      </div>

      {/* Top KPI Cards */}
      {isStatsError ? (
        <QueryErrorState
          title="Unable to load daily summary"
          onRetry={() => void refetchStats()}
          compact
        />
      ) : (
        <StatsGrid stats={stats} isLoading={isStatsLoading} />
      )}

      {/* Daily Goal Progress Bar */}
      <DailyGoalProgressBar
        consumed={totalKcal}
        burned={burnedToday}
        goal={dailyGoal}
        macros={stats?.macrosEstimate}
        isLoading={isStatsLoading}
      />

      {/* 3 Daily Consistency Streaks (Animated Fire) */}
      <StreaksPanel streaks={user?.streaks} />

      {/* Personalized Nutrition & Fitness Plan */}
      <PersonalizedPlanCard
        fitnessGoal={user?.fitnessGoal}
        recommendations={user?.recommendations}
      />

      {/* Quick Workout Burn & Body Architecture Links */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="kcalio-card-enter border-border/70 bg-card shadow-xs transition-colors hover:border-emerald-500/40">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                <Dumbbell className="size-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {t("dash.trainingBurn")}
                </p>
                <p className="flex items-center gap-1.5 text-base font-bold text-foreground">
                  <Flame className="size-4 text-amber-500" aria-hidden="true" />
                  {formatKcal(burnedToday)} kcal burned
                </p>
                <p className="text-xs text-muted-foreground">
                  {completedWorkouts}/{plannedWorkouts} workout(s) checked off
                </p>
              </div>
            </div>
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link href="/dashboard/workouts">
                {t("dash.openWorkouts")}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="kcalio-card-enter border-border/70 bg-card shadow-xs transition-colors hover:border-sky-500/40">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400">
                <Activity className="size-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Body Architecture &amp; Weight History
                </p>
                <p className="text-base font-bold text-foreground">
                  {user?.weight ? `${user.weight} kg` : "Weight —"} ·{" "}
                  {user?.height ? `${user.height} cm` : "Height —"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {userBmi ? `Current BMI: ${userBmi}` : "Log daily measurements & view 30d history"}
                </p>
              </div>
            </div>
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link href="/dashboard/body">
                Body Studio
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Interactive Recharts Visualizations */}
      <Suspense fallback={<Skeleton className="h-85 w-full rounded-2xl" />}>
        <DashboardCharts stats={stats} isLoading={isStatsLoading} />
      </Suspense>

      {/* Live Portion & Cooking-Style Simulator */}
      <Suspense fallback={<Skeleton className="h-65 w-full rounded-2xl" />}>
        <InteractiveCalorieSimulator
          foods={foods}
          selectedDate={selectedDate}
          currentTotalKcal={totalKcal}
          dailyGoal={dailyGoal}
          onPrefillModal={(prefill) => openAddModal(prefill)}
        />
      </Suspense>

      {/* 8-Slot Daily Timeline */}
      <Card className="border-border/70 bg-card shadow-xs">
        <CardHeader className="pb-3">
          {quickAddFoods.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-border/60 pb-3">
              <span className="text-xs font-medium text-muted-foreground">
                Quick add:
              </span>
              {quickAddFoods.map((food) => (
                <Button
                  key={food.id}
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    openAddModal({
                      foodItemId: food.id,
                      foodName: food.name,
                      category: food.category,
                      kcalPer100g: food.kcalPer100g,
                      cookingStyle: food.defaultCookingStyle,
                    })
                  }
                  className="h-8 rounded-full px-3 text-xs"
                >
                  + {food.name}
                </Button>
              ))}
            </div>
          )}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Utensils className="size-4" aria-hidden="true" />
              </div>
              <div>
                <CardTitle className="text-base font-semibold">
                  Daily 8-Slot Timeline ({filteredMeals.length})
                </CardTitle>
                <CardDescription>
                  3-hour slots covering 00:00–24:00 in your timezone
                </CardDescription>
              </div>
            </div>

            {periodFilter !== "ALL" && (
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => setPeriodFilter("ALL")}
              >
                Show all 8 slots
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent>
          {isMealsError ? (
            <QueryErrorState
              title="Unable to load meals"
              onRetry={() => void refetchMeals()}
              compact
            />
          ) : isMealsLoading ? (
            <div className="space-y-2.5">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : (
            <div className="space-y-2">
              {slots
                .filter((s) => periodFilter === "ALL" || s.key === periodFilter)
                .map((slot) => {
                  const slotMeals = allMeals.filter(
                    (m) => (m.slot ?? m.period) === slot.key
                  );
                  const slotTotal = slotMeals.reduce(
                    (sum, m) => sum + Math.round(m.totalKcal),
                    0
                  );
                  const isCurrent = isTodaySelected && slot.key === currentSlotKey;

                  return (
                    <div
                      key={slot.key}
                      className={cn(
                        "rounded-xl border transition-colors",
                        isCurrent
                          ? "border-primary/50 bg-primary/5"
                          : "border-border/70 bg-muted/15",
                        slotMeals.length === 0 ? "px-3 py-2" : "p-3"
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="size-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: slot.color }}
                            aria-hidden="true"
                          />
                          <span className="font-mono text-xs text-muted-foreground">
                            {slot.timeRange}
                          </span>
                          <span className="text-sm font-semibold text-foreground">
                            {slot.label}
                          </span>
                          {isCurrent && (
                            <Badge className="h-4 px-1.5 text-[10px]">
                              Current
                            </Badge>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-foreground">
                            {formatKcal(slotTotal)} kcal
                          </span>
                          <Button
                            type="button"
                            size="xs"
                            variant={isCurrent ? "default" : "outline"}
                            className="gap-1"
                            onClick={() => openAddModal({ period: slot.key })}
                          >
                            <Plus className="size-3" aria-hidden="true" />
                            Add
                          </Button>
                        </div>
                      </div>

                      {slotMeals.length > 0 && (
                        <div className="mt-2.5 space-y-1.5 border-t border-border/50 pt-2">
                          {slotMeals.map((meal) => {
                            const styleMeta =
                              COOKING_STYLE_META[meal.cookingStyle];
                            return (
                              <div
                                key={meal.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-card/80 px-2.5 py-2"
                              >
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <FoodImage
                                    src={meal.foodImageUrl}
                                    alt={meal.foodName}
                                    className="size-9"
                                  />
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-medium text-foreground">
                                      {meal.foodName}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                                      <span className="font-mono">
                                        {meal.grams}g
                                      </span>
                                      <span>·</span>
                                      <span
                                        className={cn(
                                          "inline-flex items-center rounded-full border px-1.5 py-0 text-[10px] font-medium",
                                          styleMeta.badgeClass
                                        )}
                                      >
                                        {styleMeta.shortLabel}
                                      </span>
                                      {meal.notes && (
                                        <>
                                          <span>·</span>
                                          <span className="truncate">
                                            {meal.notes}
                                          </span>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-xs font-semibold text-foreground">
                                    {formatKcal(meal.totalKcal)} kcal
                                  </span>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label={`Edit ${meal.foodName}`}
                                    onClick={() => openEditModal(meal)}
                                  >
                                    <Edit3
                                      className="size-3.5"
                                      aria-hidden="true"
                                    />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label={`Delete ${meal.foodName}`}
                                    onClick={() => setMealPendingDelete(meal)}
                                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                  >
                                    <Trash2
                                      className="size-3.5"
                                      aria-hidden="true"
                                    />
                                  </Button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Meal Modal */}
      <MealEntryModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        selectedDate={selectedDate}
        foods={foods}
        editingMeal={editingMeal}
        prefill={modalPrefill}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(mealPendingDelete)}
        onOpenChange={(open) => {
          if (!open) setMealPendingDelete(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Remove meal entry?</DialogTitle>
            <DialogDescription>
              This will permanently remove{" "}
              <span className="font-semibold text-foreground">
                {mealPendingDelete?.foodName}
              </span>{" "}
              ({mealPendingDelete ? formatKcal(mealPendingDelete.totalKcal) : 0}{" "}
              kcal) from {selectedDate}.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setMealPendingDelete(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isDeleting}
              onClick={confirmDeleteMeal}
            >
              {isDeleting ? "Removing..." : "Delete Entry"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
