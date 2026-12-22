"use client";

import { useState } from "react";
import Link from "next/link";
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
import { DashboardCharts } from "@/components/dashboard/DashboardCharts";
import { DailyGoalProgressBar } from "@/components/dashboard/DailyGoalProgressBar";
import { InteractiveCalorieSimulator } from "@/components/dashboard/InteractiveCalorieSimulator";
import {
  MealEntryModal,
  type MealModalPrefill,
} from "@/components/dashboard/MealEntryModal";
import { StatsGrid } from "@/components/dashboard/stats/StatsGrid";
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  calculateBmi,
  COOKING_STYLE_META,
  MEAL_PERIOD_META,
  MEAL_PERIOD_ORDER,
  cn,
  formatKcal,
  getTodayDateKey,
  parseCalendarDate,
  toDateKey,
} from "@/lib/utils";
import { useAppSelector } from "@/store";
import { useGetDashboardStatsQuery } from "@/store/api/dashboardApi";
import {
  useDeleteMealMutation,
  useGetFoodsQuery,
  useGetMealsQuery,
} from "@/store/api/mealsApi";
import type { MealPeriod } from "@/types/enum";
import type { MealLogDTO } from "@/types/meal";

function shiftDateKeyLocal(dateKey: string, delta: number): string {
  const d = parseCalendarDate(dateKey);
  d.setUTCDate(d.getUTCDate() + delta);
  return toDateKey(d);
}

export function UserDashboardView() {
  const user = useAppSelector((state) => state.user.user);
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getTodayDateKey()
  );
  const [periodFilter, setPeriodFilter] = useState<"ALL" | MealPeriod>("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMeal, setEditingMeal] = useState<MealLogDTO | null>(null);
  const [modalPrefill, setModalPrefill] = useState<MealModalPrefill | null>(
    null
  );
  const [mealPendingDelete, setMealPendingDelete] = useState<MealLogDTO | null>(
    null
  );

  const { data: stats, isLoading: isStatsLoading } = useGetDashboardStatsQuery({
    date: selectedDate,
  });
  const { data: mealsData, isLoading: isMealsLoading } = useGetMealsQuery({
    date: selectedDate,
  });
  const { data: foodsData } = useGetFoodsQuery();
  const [deleteMeal, { isLoading: isDeleting }] = useDeleteMealMutation();

  const foods = foodsData?.foods ?? [];
  const allMeals = mealsData?.meals ?? [];
  const filteredMeals =
    periodFilter === "ALL"
      ? allMeals
      : allMeals.filter((m) => m.period === periodFilter);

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
    try {
      await deleteMeal(mealPendingDelete.id).unwrap();
      toast.success(`Removed "${mealPendingDelete.foodName}" from log.`);
      setMealPendingDelete(null);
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
            Daily Nutrition Overview
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-foreground">
            {user?.name ? `${user.name}'s Calorie Log` : "Calorie & Meal Log"}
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
                setSelectedDate((prev) => shiftDateKeyLocal(prev, -1))
              }
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </Button>

            <Input
              aria-label="Select log date"
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="h-8 w-[142px] border-0 bg-transparent px-2 text-xs font-medium shadow-none focus-visible:ring-0"
            />

            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Next day"
              onClick={() =>
                setSelectedDate((prev) => shiftDateKeyLocal(prev, 1))
              }
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSelectedDate(getTodayDateKey())}
          >
            Today
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={() => openAddModal()}
            className="gap-1.5 font-medium"
          >
            <Plus className="size-4" aria-hidden="true" />
            Log Meal
          </Button>
        </div>
      </div>

      {/* Top KPI Cards */}
      <StatsGrid stats={stats} isLoading={isStatsLoading} />

      {/* Daily Goal Progress Bar */}
      <DailyGoalProgressBar
        consumed={totalKcal}
        burned={burnedToday}
        goal={dailyGoal}
        macros={stats?.macrosEstimate}
        isLoading={isStatsLoading}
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
                  Daily Training Burn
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
                Open Workouts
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
      <DashboardCharts stats={stats} isLoading={isStatsLoading} />

      {/* Live Portion & Cooking-Style Simulator */}
      <InteractiveCalorieSimulator
        foods={foods}
        selectedDate={selectedDate}
        currentTotalKcal={totalKcal}
        dailyGoal={dailyGoal}
        onPrefillModal={(prefill) => openAddModal(prefill)}
      />

      {/* Meal Log Table */}
      <Card className="border-border/70 bg-card shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Utensils className="size-4" aria-hidden="true" />
              </div>
              <div>
                <CardTitle className="text-base font-semibold">
                  Meal Entries ({filteredMeals.length})
                </CardTitle>
                <CardDescription>
                  Click edit to adjust grams or curry richness, or add a new item
                </CardDescription>
              </div>
            </div>

            <Tabs
              value={periodFilter}
              onValueChange={(val) => setPeriodFilter(val as "ALL" | MealPeriod)}
            >
              <TabsList className="h-8 flex-wrap">
                <TabsTrigger value="ALL" className="text-xs">
                  All
                </TabsTrigger>
                {MEAL_PERIOD_ORDER.map((period) => (
                  <TabsTrigger key={period} value={period} className="text-xs">
                    {MEAL_PERIOD_META[period].label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
        </CardHeader>

        <CardContent>
          {isMealsLoading ? (
            <div className="space-y-2.5">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : filteredMeals.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-4 py-10 text-center">
              <Utensils
                className="mb-2 size-8 text-muted-foreground/60"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-foreground">
                No meals logged for {selectedDate}
                {periodFilter !== "ALL"
                  ? ` (${MEAL_PERIOD_META[periodFilter].label})`
                  : ""}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Add rice, ruti, fish curry, torkari, or snacks to track your intake.
              </p>
              <Button
                type="button"
                size="sm"
                className="mt-4 gap-1.5"
                onClick={() =>
                  openAddModal(
                    periodFilter !== "ALL" ? { period: periodFilter } : undefined
                  )
                }
              >
                <Plus className="size-4" aria-hidden="true" />
                Add First Meal
              </Button>
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-label="Daily meal log table"
              className="overflow-x-auto rounded-xl border border-border/70"
            >
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead scope="col">Period</TableHead>
                    <TableHead scope="col">Food Item</TableHead>
                    <TableHead scope="col">Cooking Style</TableHead>
                    <TableHead scope="col" className="text-right">
                      Portion
                    </TableHead>
                    <TableHead scope="col" className="text-right">
                      kcal / 100g
                    </TableHead>
                    <TableHead scope="col" className="text-right">
                      Total kcal
                    </TableHead>
                    <TableHead scope="col" className="text-right">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMeals.map((meal) => {
                    const styleMeta = COOKING_STYLE_META[meal.cookingStyle];
                    const periodMeta = MEAL_PERIOD_META[meal.period];
                    return (
                      <TableRow key={meal.id}>
                        <TableCell>
                          <Badge variant="outline" className="font-medium">
                            {periodMeta.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="min-w-[160px]">
                            <p className="font-medium text-foreground">
                              {meal.foodName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {meal.category}
                              {meal.notes ? ` · ${meal.notes}` : ""}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
                              styleMeta.badgeClass
                            )}
                          >
                            {styleMeta.label}
                          </span>
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          {meal.grams}g
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs text-muted-foreground">
                          {meal.kcalPer100g}
                        </TableCell>
                        <TableCell className="text-right font-mono font-semibold text-foreground">
                          {formatKcal(meal.totalKcal)} kcal
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Edit ${meal.foodName}`}
                              onClick={() => openEditModal(meal)}
                            >
                              <Edit3 className="size-3.5" aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Delete ${meal.foodName}`}
                              onClick={() => setMealPendingDelete(meal)}
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="size-3.5" aria-hidden="true" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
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
