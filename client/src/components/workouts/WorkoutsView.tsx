"use client";

import { useMemo, useState, type FormEvent } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Flame,
  Loader2,
  Minus,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AnimatedCounter } from "@/components/dashboard/AnimatedCounter";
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
import { Label } from "@/components/ui/label";
import { QueryErrorState } from "@/components/ui/query-error-state";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { WorkoutCardSkeleton } from "@/components/skeletons/PageSkeletons";
import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import { WorkoutAnimationFigure } from "@/components/workouts/WorkoutAnimationFigure";
import { WorkoutVideoPlayer } from "@/components/workouts/WorkoutVideoPlayer";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  WORKOUT_SPLIT_META,
  WORKOUT_SPLIT_ORDER,
  calculateWorkoutCalories,
  cn,
  formatKcal,
  getTodayDateKey,
  parseCalendarDate,
  toDateKey,
} from "@/lib/utils";
import { useAppSelector } from "@/store";
import { useTranslation } from "@/i18n/I18nProvider";
import {
  useAddSplitRoutineToDayMutation,
  useCreateWorkoutLogMutation,
  useDeleteWorkoutLogMutation,
  useGetCatalogExercisesQuery,
  useGetDailyWorkoutsQuery,
  useGetWeeklyScheduleQuery,
  useGetWorkoutExercisesQuery,
  useReorderWorkoutLogsMutation,
  useUpdateWeeklyScheduleMutation,
  useUpdateWorkoutLogMutation,
} from "@/store/api/workoutsApi";
import {
  Role,
  WorkoutEnvironment,
  WorkoutMeasureType,
  WorkoutSplit,
} from "@/types/enum";
import type {
  CatalogExercise,
  WeeklyScheduleDay,
  WorkoutExercise,
  WorkoutLog,
} from "@/types/workout";

const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const base = parseCalendarDate(dateKey);
  return toDateKey(new Date(base.getTime() + deltaDays * 86_400_000));
}

export function WorkoutsView() {
  const user = useAppSelector((state) => state.user.user);
  if (user?.role === Role.ADMIN) {
    return (
      <Card className="kcalio-page-enter min-w-0 rounded-3xl border border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle>Admin Monitoring Mode</CardTitle>
          <CardDescription>
            Administrators monitor the platform and manage the catalog, and do not log personal workouts.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }
  return <WorkoutsViewContent />;
}

function WorkoutsViewContent() {
  const { t } = useTranslation();
  const user = useAppSelector((state) => state.user.user);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlDate = searchParams.get("date");
  const validUrlDate =
    urlDate && /^\d{4}-\d{2}-\d{2}$/.test(urlDate) ? urlDate : null;
  const urlEnv = searchParams.get("_tab") ?? searchParams.get("env");
  const validUrlEnv: WorkoutEnvironment =
    urlEnv === WorkoutEnvironment.GYM
      ? WorkoutEnvironment.GYM
      : WorkoutEnvironment.HOME;

  const todayKey = getTodayDateKey(user?.timezone);
  const [selectedDate, setSelectedDate] = useState(validUrlDate ?? todayKey);
  const [selectedSplit, setSelectedSplit] = useState<WorkoutSplit | "ALL">(
    "ALL"
  );
  const [environmentTab, setEnvironmentTab] =
    useState<WorkoutEnvironment>(validUrlEnv);

  function updateSelectedDate(nextOrUpdater: string | ((prev: string) => string)) {
    setSelectedDate((prev) => {
      const next =
        typeof nextOrUpdater === "function" ? nextOrUpdater(prev) : nextOrUpdater;
      if (next !== prev) {
        const params = new URLSearchParams(searchParams.toString());
        params.set("date", next);
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
      }
      return next;
    });
  }

  function updateEnvironmentTab(nextEnv: WorkoutEnvironment) {
    setEnvironmentTab(nextEnv);
    const params = new URLSearchParams(searchParams.toString());
    params.set("_tab", nextEnv);
    params.delete("env");
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }
  const [customSplitFilter, setCustomSplitFilter] = useState("");
  const [catalogSearch, setCatalogSearch] = useState("");

  // Custom Sets & Reps Dialog when adding a catalog exercise
  const [addingExercise, setAddingExercise] = useState<CatalogExercise | null>(
    null
  );
  const [customSets, setCustomSets] = useState("3");
  const [customReps, setCustomReps] = useState("12");
  const [customDuration, setCustomDuration] = useState("30");

  const { data: libraryData, isLoading: isLibraryLoading } =
    useGetWorkoutExercisesQuery();
  const {
    data: catalogData,
    isLoading: isCatalogLoading,
    isError: isCatalogError,
    refetch: refetchCatalog,
  } = useGetCatalogExercisesQuery({
    environment: environmentTab,
    split:
      selectedSplit !== "ALL" && selectedSplit !== WorkoutSplit.CUSTOM
        ? selectedSplit
        : undefined,
    search: catalogSearch.trim() || undefined,
  });
  const {
    data: dailyData,
    isFetching: isDailyLoading,
    isError: isDailyError,
    refetch: refetchDaily,
  } = useGetDailyWorkoutsQuery({ date: selectedDate });
  const { data: scheduleData } = useGetWeeklyScheduleQuery();
  const [updateWeeklySchedule, { isLoading: isSavingSchedule }] =
    useUpdateWeeklyScheduleMutation();
  const [scheduleDraft, setScheduleDraft] = useState<WeeklyScheduleDay[] | null>(
    null
  );
  const effectiveSchedule: WeeklyScheduleDay[] = useMemo(() => {
    if (scheduleDraft) return scheduleDraft;
    if (scheduleData?.days && scheduleData.days.length > 0) {
      return scheduleData.days;
    }
    return Array.from({ length: 7 }, (_, dayOfWeek) => ({
      dayOfWeek,
      split: null,
      isRestDay: dayOfWeek === 5,
      customName: null,
    }));
  }, [scheduleDraft, scheduleData]);

  const [addSplitRoutine, { isLoading: isAddingSplit }] =
    useAddSplitRoutineToDayMutation();
  const [createWorkoutLog, { isLoading: isAddingExercise }] =
    useCreateWorkoutLogMutation();
  const [updateWorkoutLog] = useUpdateWorkoutLogMutation();
  const [reorderWorkoutLogs] = useReorderWorkoutLogsMutation();
  const [deleteWorkoutLog] = useDeleteWorkoutLogMutation();

  const exercises = useMemo(
    () => libraryData?.exercises ?? [],
    [libraryData?.exercises]
  );
  const logs = dailyData?.logs ?? [];
  const summary = dailyData?.summary ?? {
    totalPlannedKcal: 0,
    totalBurnedKcal: 0,
    completedCount: 0,
    totalCount: 0,
  };

  const filteredLibrary = useMemo(() => {
    if (selectedSplit === "ALL") return exercises;
    return exercises.filter((ex) => {
      if (ex.split !== selectedSplit) return false;
      if (selectedSplit === WorkoutSplit.CUSTOM && customSplitFilter.trim()) {
        return (ex.customSplitName ?? "")
          .toLowerCase()
          .includes(customSplitFilter.trim().toLowerCase());
      }
      return true;
    });
  }, [exercises, selectedSplit, customSplitFilter]);

  const completionPercent =
    summary.totalCount > 0
      ? Math.round((summary.completedCount / summary.totalCount) * 100)
      : 0;

  async function handleAddSplitToDay() {
    if (selectedSplit === "ALL") {
      toast.info("Pick a workout split (Chest Day, Leg Day, Full Body, etc.) first.");
      return;
    }
    try {
      const res = await addSplitRoutine({
        date: selectedDate,
        split: selectedSplit,
        customSplitName:
          selectedSplit === WorkoutSplit.CUSTOM && customSplitFilter.trim()
            ? customSplitFilter.trim()
            : undefined,
      }).unwrap();
      if (res.skippedCount > 0) {
        toast.success(
          `Added ${res.addedCount} ${WORKOUT_SPLIT_META[selectedSplit].label} exercise(s) (${res.skippedCount} already planned).`
        );
      } else {
        toast.success(
          `Added ${res.addedCount} ${WORKOUT_SPLIT_META[selectedSplit].label} exercise(s) to ${selectedDate}.`
        );
      }
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string } };
      toast.error(
        apiErr?.data?.message ||
          "No exercises match that split yet. Create one first!"
      );
    }
  }

  function openCustomizeAddModal(ex: CatalogExercise) {
    setAddingExercise(ex);
    setCustomSets(String(ex.defaultSets));
    setCustomReps(String(ex.defaultReps));
    setCustomDuration(String(ex.defaultDurationSeconds ?? 30));
  }

  async function handleConfirmAddCatalogExercise(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!addingExercise) return;
    const ex = addingExercise;
    const setsNum = Math.max(1, Math.min(30, Number(customSets) || ex.defaultSets));
    const repsNum = Math.max(1, Math.min(500, Number(customReps) || ex.defaultReps));
    const durNum =
      ex.measureType === WorkoutMeasureType.SECONDS
        ? Math.max(5, Math.min(3600, Number(customDuration) || 30))
        : null;

    try {
      await createWorkoutLog({
        date: selectedDate,
        exerciseId: ex.id,
        environment: ex.environment,
        split: ex.split,
        exerciseName: ex.name,
        targetMuscle: ex.muscles,
        sets: setsNum,
        reps: ex.measureType === WorkoutMeasureType.SECONDS ? 1 : repsNum,
        measureType: ex.measureType,
        durationSeconds: durNum,
        kcalPerSet: ex.kcalPerSet,
        animationKey: ex.animationKey,
        videoPath: ex.videoPath,
        posterPath: ex.posterPath,
        completed: false,
      }).unwrap();
      toast.success(`Added ${ex.name} (${setsNum} sets) to ${selectedDate}.`);
      setAddingExercise(null);
    } catch {
      toast.error("Failed to add catalog exercise.");
    }
  }

  async function handleSaveWeeklySchedule() {
    try {
      await updateWeeklySchedule({ days: effectiveSchedule }).unwrap();
      setScheduleDraft(null);
      toast.success("Weekly workout schedule saved!");
    } catch {
      toast.error("Could not save weekly schedule.");
    }
  }

  async function handleAddSingleExercise(ex: WorkoutExercise) {
    try {
      await createWorkoutLog({
        date: selectedDate,
        split: ex.split,
        customSplitName: ex.customSplitName ?? undefined,
        exerciseName: ex.name,
        targetMuscle: ex.targetMuscle,
        sets: ex.defaultSets,
        reps: ex.defaultReps,
        measureType: ex.measureType ?? WorkoutMeasureType.REPS,
        durationSeconds: ex.defaultDurationSeconds ?? null,
        kcalPerSet: ex.kcalPerSet,
        animationKey: ex.animationKey,
        completed: false,
      }).unwrap();
      toast.success(`Added ${ex.name} to ${selectedDate}.`);
    } catch {
      toast.error("Failed to add workout to today's list.");
    }
  }

  function getCompletedSetIndices(log: WorkoutLog): number[] {
    const sets = Math.max(1, log.sets || 1);
    if (Array.isArray(log.completedSetIndices)) {
      return log.completedSetIndices.filter(
        (idx) => Number.isInteger(idx) && idx >= 0 && idx < sets
      );
    }
    return log.completed ? Array.from({ length: sets }, (_, i) => i) : [];
  }

  function getEarnedBurn(log: WorkoutLog): number {
    const sets = Math.max(1, log.sets || 1);
    const count = getCompletedSetIndices(log).length;
    if (count === 0) return 0;
    if (count >= sets) return log.caloriesBurned;
    return Math.round((log.caloriesBurned * count) / sets);
  }

  async function handleToggleCheckmark(log: WorkoutLog) {
    const nextCompleted = !log.completed;
    try {
      await updateWorkoutLog({
        id: log.id,
        body: { completed: nextCompleted },
      }).unwrap();
      toast.success(
        nextCompleted
          ? `Checked off ${log.exerciseName} (+${log.caloriesBurned} kcal burned!)`
          : `Unchecked ${log.exerciseName}.`
      );
    } catch {
      toast.error("Could not update workout status.");
    }
  }

  async function handleToggleSet(log: WorkoutLog, setIndex: number) {
    const current = getCompletedSetIndices(log);
    const exists = current.includes(setIndex);
    const next = exists
      ? current.filter((idx) => idx !== setIndex)
      : [...current, setIndex].sort((a, b) => a - b);
    try {
      await updateWorkoutLog({
        id: log.id,
        body: { completedSetIndices: next },
      }).unwrap();
    } catch {
      toast.error("Could not update set status.");
    }
  }

  async function handleMoveLog(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= logs.length) return;
    const reordered = [...logs];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    try {
      await reorderWorkoutLogs({
        date: selectedDate,
        orderedIds: reordered.map((l) => l.id),
      }).unwrap();
    } catch {
      toast.error("Could not reorder workouts.");
    }
  }

  async function handleAdjustVolume(
    log: WorkoutLog,
    deltaSets: number,
    deltaReps: number
  ) {
    const nextSets = Math.max(1, Math.min(30, log.sets + deltaSets));
    const nextReps = Math.max(1, Math.min(500, log.reps + deltaReps));
    if (nextSets === log.sets && nextReps === log.reps) return;

    try {
      await updateWorkoutLog({
        id: log.id,
        body: { sets: nextSets, reps: nextReps },
      }).unwrap();
    } catch {
      toast.error("Could not update sets/reps.");
    }
  }

  async function handleDeleteLog(id: string, name: string) {
    const deleted = logs.find((l) => l.id === id);
    try {
      await deleteWorkoutLog(id).unwrap();
      toast.success(`Removed ${name} from ${selectedDate}.`, {
        action: deleted
          ? {
              label: "Undo",
              onClick: () => {
                void createWorkoutLog({
                  date: deleted.date,
                  split: deleted.split,
                  customSplitName: deleted.customSplitName ?? undefined,
                  exerciseName: deleted.exerciseName,
                  targetMuscle: deleted.targetMuscle,
                  sets: deleted.sets,
                  reps: deleted.reps,
                  measureType: deleted.measureType ?? WorkoutMeasureType.REPS,
                  durationSeconds: deleted.durationSeconds ?? null,
                  kcalPerSet: deleted.kcalPerSet,
                  animationKey: deleted.animationKey,
                  completed: deleted.completed,
                  notes: deleted.notes ?? undefined,
                })
                  .unwrap()
                  .then(() => toast.success(`Restored ${name}.`))
                  .catch(() => toast.error("Could not restore workout."));
              },
            }
          : undefined,
      });
    } catch {
      toast.error("Could not remove exercise.");
    }
  }

  const todayDow = parseCalendarDate(selectedDate).getUTCDay();
  const todayScheduledDay = effectiveSchedule.find((d) => d.dayOfWeek === todayDow);

  return (
    <div className="kcalio-page-enter mx-auto w-full max-w-[1600px] min-w-0 space-y-4 sm:space-y-6">
      {/* Page Header & Date Controls */}
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-balance text-foreground sm:text-4xl">
            {t("workouts.title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground sm:text-base">
            {t("workouts.subtitle")}
          </p>
        </div>

        <div className="flex max-w-full flex-wrap items-center gap-2">
          <div className="flex max-w-full items-center rounded-2xl border border-border bg-card p-1 shadow-sm">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Previous day"
              className="size-10 shrink-0 rounded-xl"
              onClick={() => updateSelectedDate((d) => shiftDateKey(d, -1))}
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </Button>
            <div className="relative flex items-center px-1">
              <CalendarDays
                className="pointer-events-none mr-1.5 size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="date"
                aria-label="Workout log date"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) updateSelectedDate(e.target.value);
                }}
                className="h-10 w-36 min-w-0 border-0 bg-transparent px-1 font-mono text-sm shadow-none focus-visible:ring-0"
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Next day"
              className="size-10 shrink-0 rounded-xl"
              onClick={() => updateSelectedDate((d) => shiftDateKey(d, 1))}
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          </div>

          {selectedDate !== todayKey && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => updateSelectedDate(todayKey)}
              className="min-h-11 rounded-xl px-4 font-semibold"
            >
              {t("common.today")}
            </Button>
          )}
        </div>
      </div>

      {/* Animated Daily Calorie Burn Summary Banner */}
      <Card className="kcalio-card-enter overflow-hidden rounded-3xl border border-border bg-linear-to-r from-card via-card to-lime-400/15 shadow-sm dark:to-lime-400/10">
        <CardContent className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-3 sm:items-center sm:p-6">
          <div className="flex items-center gap-3.5">
            <div className="kcalio-lime-glow flex size-13 shrink-0 items-center justify-center rounded-3xl bg-lime-400 text-emerald-950">
              <Flame className="size-7" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Estimated Burned ({selectedDate})
              </p>
              <p className="text-2xl font-extrabold tracking-tight break-words text-foreground tabular-nums sm:text-3xl">
                <AnimatedCounter value={summary.totalBurnedKcal} suffix=" kcal est." />
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">
                Checklist Progress
              </span>
              <span className="font-mono text-muted-foreground">
                {summary.completedCount}/{summary.totalCount} done ({completionPercent}%)
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-accent dark:bg-muted" role="progressbar" aria-valuenow={completionPercent} aria-valuemin={0} aria-valuemax={100} aria-label="Checklist progress">
              <div
                className="kcalio-progress-animated h-full rounded-full bg-linear-to-r from-lime-400 to-emerald-500"
                style={{ width: `${completionPercent}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
            <div className="text-left sm:text-right">
              <p className="text-xs text-muted-foreground">Planned Routine Est.</p>
              <p className="font-mono text-sm font-semibold text-foreground">
                ~{formatKcal(summary.totalPlannedKcal)} kcal
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Personalized Split Selector & Quick Library */}
      <Card className="kcalio-card-enter min-w-0 rounded-3xl border border-border bg-card shadow-sm" style={{ animationDelay: "60ms" }}>
        <CardHeader className="pb-3">
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg font-bold text-foreground sm:text-xl">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-lime-400/25 text-emerald-700 dark:bg-lime-400/15 dark:text-lime-300"><Dumbbell className="size-4.5" aria-hidden="true" /></span>
                Personalize Your Split &amp; Add Workouts
              </CardTitle>
              <CardDescription>
                Choose Chest Day, Leg Day, Full Body, or custom splits—load a full
                day in one click or add single movements
              </CardDescription>
            </div>
            {selectedSplit !== "ALL" && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={isAddingSplit}
                onClick={handleAddSplitToDay}
                className="kcalio-lime-glow min-h-11 gap-1.5 rounded-xl bg-lime-400 px-4 font-bold text-emerald-950 hover:bg-lime-300"
              >
                {isAddingSplit ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="size-4" aria-hidden="true" />
                )}
                Add Full {WORKOUT_SPLIT_META[selectedSplit].shortLabel} Split
              </Button>
            )}
          </div>

          <div
            className="kcalio-no-scrollbar -mx-1 mt-3 flex max-w-full gap-1.5 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
            role="tablist"
            aria-label="Workout split selector"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedSplit === "ALL"}
              onClick={() => setSelectedSplit("ALL")}
              className={cn(
                "min-h-10 shrink-0 rounded-full border px-4 py-2 text-xs font-semibold whitespace-nowrap transition-all focus-visible:ring-2 focus-visible:ring-lime-400 focus-visible:outline-none sm:text-sm",
                selectedSplit === "ALL"
                  ? "kcalio-lime-glow border-lime-400 bg-lime-400 text-emerald-950 shadow-sm"
                  : "border-border bg-accent/60 text-muted-foreground hover:border-lime-400/60 hover:text-foreground dark:bg-card"
              )}
            >
              All Splits
            </button>
            {WORKOUT_SPLIT_ORDER.map((splitKey) => {
              const meta = WORKOUT_SPLIT_META[splitKey];
              const active = selectedSplit === splitKey;
              return (
                <button
                  key={splitKey}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedSplit(splitKey)}
                  className={cn(
                    "min-h-10 shrink-0 rounded-full border px-4 py-2 text-xs font-semibold whitespace-nowrap transition-all focus-visible:ring-2 focus-visible:ring-lime-400 focus-visible:outline-none sm:text-sm",
                    active
                      ? "kcalio-lime-glow border-lime-400 bg-lime-400 text-emerald-950 shadow-sm"
                      : "border-border bg-accent/60 text-muted-foreground hover:border-lime-400/60 hover:text-foreground dark:bg-card"
                  )}
                >
                  {meta.label}
                </button>
              );
            })}
          </div>

          {selectedSplit === WorkoutSplit.CUSTOM && (
            <div className="mt-3 max-w-xs">
              <Input
                placeholder="Filter by your custom split name..."
                value={customSplitFilter}
                onChange={(e) => setCustomSplitFilter(e.target.value)}
                className="h-11 rounded-xl bg-background text-sm"
              />
            </div>
          )}
        </CardHeader>

        <CardContent>
          <Tabs
            value={environmentTab}
            onValueChange={(v) => updateEnvironmentTab(v as WorkoutEnvironment)}
            className="mb-5 space-y-4"
          >
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
              <TabsList className="min-h-12 max-w-full rounded-2xl border border-border bg-accent/70 p-1 dark:bg-card">
                <TabsTrigger value={WorkoutEnvironment.HOME} className="min-h-10 rounded-xl px-3 text-xs font-semibold whitespace-nowrap data-active:bg-lime-400 data-active:text-emerald-950 data-active:shadow-sm dark:data-active:bg-lime-400 dark:data-active:text-emerald-950 sm:px-4 sm:text-sm">Home Bodyweight</TabsTrigger>
                <TabsTrigger value={WorkoutEnvironment.GYM} className="min-h-10 rounded-xl px-3 text-xs font-semibold whitespace-nowrap data-active:bg-lime-400 data-active:text-emerald-950 data-active:shadow-sm dark:data-active:bg-lime-400 dark:data-active:text-emerald-950 sm:px-4 sm:text-sm">Gym Equipment</TabsTrigger>
              </TabsList>
              <Input
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                aria-label="Search exercises or muscles"
                placeholder="Search exercises or muscles..."
                className="h-11 w-full min-w-0 rounded-xl bg-background text-sm sm:w-72"
              />
            </div>

            {([WorkoutEnvironment.HOME, WorkoutEnvironment.GYM] as const).map((envKey) => (
              <TabsContent key={envKey} value={envKey} className="mt-0 space-y-3">
                {isCatalogError ? (
                  <QueryErrorState
                    title="Unable to load exercise catalog"
                    onRetry={() => void refetchCatalog()}
                    compact
                  />
                ) : isCatalogLoading ? (
                  <SkeletonRegion
                    label="Loading exercise catalog"
                    className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"
                  >
                    <WorkoutCardSkeleton />
                    <WorkoutCardSkeleton />
                    <WorkoutCardSkeleton />
                  </SkeletonRegion>
                ) : (catalogData?.exercises ?? []).length > 0 ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {(catalogData?.exercises ?? []).map((ex, exIndex) => {
                      const splitMeta = WORKOUT_SPLIT_META[ex.split];
                      const estBurn = calculateWorkoutCalories(
                        ex.defaultSets,
                        ex.defaultReps,
                        ex.kcalPerSet,
                        {
                          measureType: ex.measureType,
                          durationSeconds: ex.defaultDurationSeconds,
                          bodyWeightKg: user?.weight ?? null,
                        }
                      );
                      const volumeLabel =
                        ex.measureType === WorkoutMeasureType.SECONDS
                          ? `${ex.defaultSets} sets × ${ex.defaultDurationSeconds ?? ex.defaultReps}s`
                          : `${ex.defaultSets} sets × ${ex.defaultReps} reps`;

                      return (
                        <div
                          key={ex.id}
                          className="kcalio-card-enter kcalio-hover-lift flex min-w-0 flex-col justify-between gap-3 rounded-3xl border border-border bg-card p-3 shadow-sm hover:border-lime-400/60"
                          style={{ animationDelay: `${Math.min(exIndex, 8) * 50}ms`, animationFillMode: "backwards" }}
                        >
                          <WorkoutVideoPlayer
                            videoPath={ex.videoPath}
                            posterPath={ex.posterPath}
                            animationKey={ex.animationKey}
                            name={ex.name}
                            cues={ex.cues}
                          />
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    "px-1.5 py-0 text-[10px]",
                                    splitMeta.badgeClass
                                  )}
                                >
                                  {splitMeta.shortLabel}
                                </Badge>
                                <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                                  {ex.level}
                                </Badge>
                                <span className="font-mono text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                                  ~{estBurn} kcal est.
                                </span>
                              </div>
                              <p className="mt-1.5 line-clamp-2 text-base font-bold break-words text-foreground">
                                {ex.name}
                              </p>
                              <p className="line-clamp-2 text-xs break-words text-muted-foreground">
                                {volumeLabel} · {ex.muscles}
                              </p>
                            </div>
                            <Button
                              type="button"
                              size="xs"
                              disabled={isAddingExercise}
                              onClick={() => openCustomizeAddModal(ex)}
                              aria-label={`Add ${ex.name}`}
                              className="kcalio-lime-glow min-h-10 shrink-0 gap-1 rounded-xl bg-lime-400 px-3.5 text-sm font-bold text-emerald-950 hover:bg-lime-300"
                            >
                              <Plus className="size-4" aria-hidden="true" />
                              Add
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-3xl border border-dashed border-border bg-accent/40 p-6 text-center text-sm text-muted-foreground">
                    No {envKey === WorkoutEnvironment.HOME ? "Home" : "Gym"} exercises match the selected filter.
                  </div>
                )}
              </TabsContent>
            ))}
          </Tabs>

          {isLibraryLoading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-24 rounded-xl" />
              <Skeleton className="h-24 rounded-xl" />
              <Skeleton className="h-24 rounded-xl" />
            </div>
          ) : filteredLibrary.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-accent/40 px-4 py-6 text-center">
              <p className="text-sm font-medium text-foreground">
                Select any exercise from the Home or Gym catalog above
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredLibrary.map((ex, exIndex) => {
                const splitMeta = WORKOUT_SPLIT_META[ex.split];
                const estBurn = calculateWorkoutCalories(
                  ex.defaultSets,
                  ex.defaultReps,
                  ex.kcalPerSet,
                  {
                    measureType: ex.measureType,
                    durationSeconds: ex.defaultDurationSeconds,
                    bodyWeightKg: user?.weight ?? null,
                  }
                );
                const volumeLabel =
                  ex.measureType === WorkoutMeasureType.SECONDS
                    ? `${ex.defaultSets} sets × ${ex.defaultDurationSeconds ?? ex.defaultReps}s`
                    : `${ex.defaultSets} sets × ${ex.defaultReps} reps`;
                return (
                  <div
                    key={ex.id}
                    className="kcalio-card-enter kcalio-hover-lift flex min-w-0 items-center gap-3 rounded-3xl border border-border bg-accent/40 p-3 hover:border-lime-400/60 dark:bg-card"
                    style={{ animationDelay: `${Math.min(exIndex, 8) * 50}ms`, animationFillMode: "backwards" }}
                  >
                    <WorkoutAnimationFigure
                      animationKey={ex.animationKey}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant="outline"
                          className={cn(
                            "px-1.5 py-0 text-[10px] font-medium",
                            splitMeta.badgeClass
                          )}
                        >
                          {ex.customSplitName || splitMeta.shortLabel}
                        </Badge>
                        <span className="font-mono text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          ~{estBurn} kcal est.
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm font-bold break-words text-foreground">
                        {ex.name}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {volumeLabel} ·{" "}
                        {ex.targetMuscle}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <Button
                        type="button"
                        size="icon-sm"
                        disabled={isAddingExercise}
                        aria-label={`Add ${ex.name} to ${selectedDate}`}
                        onClick={() => handleAddSingleExercise(ex)}
                        className="kcalio-lime-glow size-10 rounded-xl bg-lime-400 text-emerald-950 hover:bg-lime-300"
                      >
                        <Plus className="size-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Daily Workout Checklist with Animated Figures & Checkmark Burn Toggle */}
      <section aria-label="Daily workout checklist" className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
              Today&apos;s Active Checklist ({logs.length})
            </h2>
            <p className="text-xs text-muted-foreground">
              Adjust sets or reps anytime and click the checkmark to count burned
              calories toward today&apos;s energy balance
            </p>
          </div>
        </div>

        {isDailyError ? (
          <QueryErrorState
            title="Unable to load today's workouts"
            onRetry={() => void refetchDaily()}
            compact
          />
        ) : isDailyLoading && logs.length === 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Skeleton className="h-36 rounded-2xl" />
            <Skeleton className="h-36 rounded-2xl" />
          </div>
        ) : logs.length === 0 ? (
          <Card className="kcalio-card-enter rounded-3xl border border-dashed border-border bg-accent/40 shadow-none">
            <CardContent className="flex flex-col items-center justify-center py-10 text-center">
              <Dumbbell
                className="mb-2 size-8 text-muted-foreground/60"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-foreground">
                No workouts scheduled for {selectedDate}
              </p>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">
                Pick a split like Chest Day, Leg Day, or Full Body above and click
                &ldquo;Add Full Split&rdquo; or tap + on individual movements.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:gap-4 xl:grid-cols-2">
            {logs.map((log, logIndex) => {
              const splitMeta = WORKOUT_SPLIT_META[log.split];
              const completedIndices = getCompletedSetIndices(log);
              const earnedBurn = getEarnedBurn(log);
              const setsCount = Math.max(1, log.sets || 1);
              return (
                <Card
                  key={log.id}
                  style={{ animationDelay: `${Math.min(logIndex, 8) * 60}ms`, animationFillMode: "backwards" }}
                  className={cn(
                    "kcalio-card-enter kcalio-hover-lift min-w-0 overflow-hidden rounded-3xl border shadow-sm transition-all duration-200",
                    log.completed
                      ? "border-lime-400/70 bg-lime-400/10 dark:bg-lime-400/5"
                      : "border-border bg-card hover:border-lime-400/50"
                  )}
                >
                  <CardContent className="flex min-w-0 flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                    <div className="flex items-center gap-3.5">
                      <button
                        type="button"
                        aria-pressed={log.completed}
                        aria-label={
                          log.completed
                            ? `Mark ${log.exerciseName} incomplete`
                            : `Check off ${log.exerciseName} as completed`
                        }
                        onClick={() => handleToggleCheckmark(log)}
                        className={cn(
                          "flex size-11 shrink-0 items-center justify-center rounded-2xl border-2 transition-all focus-visible:ring-2 focus-visible:ring-lime-400 focus-visible:outline-none",
                          log.completed
                            ? "kcalio-lime-glow border-lime-400 bg-lime-400 text-emerald-950 shadow-sm"
                            : "border-border bg-background text-muted-foreground hover:border-lime-400 hover:text-emerald-600 dark:hover:text-lime-300"
                        )}
                      >
                        <Check className="size-5 stroke-[2.5]" aria-hidden="true" />
                      </button>

                      <WorkoutAnimationFigure
                        animationKey={log.animationKey}
                        completed={log.completed}
                        size="md"
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge
                              variant="outline"
                              className={cn(
                                "px-2 py-0 text-[10px] font-medium",
                                splitMeta.badgeClass
                              )}
                            >
                              {log.customSplitName || splitMeta.label}
                            </Badge>
                            {log.completed && (
                              <Badge
                                variant="outline"
                                className="border-emerald-500/30 bg-emerald-500/15 px-2 py-0 text-[10px] text-emerald-700 dark:text-emerald-300"
                              >
                                Counted
                              </Badge>
                            )}
                          </div>
                          <h3
                            className={cn(
                              "mt-1 text-base font-bold break-words",
                              log.completed
                                ? "text-emerald-700 dark:text-emerald-300"
                                : "text-foreground"
                            )}
                          >
                            {log.exerciseName}
                          </h3>
                          <p className="text-xs break-words text-muted-foreground">
                            {log.targetMuscle}
                          </p>
                        </div>

                        <div className="flex items-center gap-1">
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/12 px-2.5 py-0.5 font-mono text-xs font-semibold text-amber-700 dark:text-amber-300">
                            <Flame className="size-3" aria-hidden="true" />
                            {earnedBurn > 0 && earnedBurn < log.caloriesBurned
                              ? `~${earnedBurn} / ${log.caloriesBurned} kcal est.`
                              : `~${log.caloriesBurned} kcal est.`}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            disabled={logIndex === 0}
                            aria-label={`Move ${log.exerciseName} up`}
                            onClick={() => handleMoveLog(logIndex, -1)}
                            className="size-10 rounded-xl text-muted-foreground hover:text-foreground"
                          >
                            <ArrowUp className="size-3.5" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            disabled={logIndex === logs.length - 1}
                            aria-label={`Move ${log.exerciseName} down`}
                            onClick={() => handleMoveLog(logIndex, 1)}
                            className="size-10 rounded-xl text-muted-foreground hover:text-foreground"
                          >
                            <ArrowDown className="size-3.5" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Remove ${log.exerciseName}`}
                            onClick={() =>
                              handleDeleteLog(log.id, log.exerciseName)
                            }
                            className="size-10 rounded-xl text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>

                      {/* Per-Set Checkboxes */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {Array.from({ length: setsCount }, (_, setIdx) => {
                          const checked = completedIndices.includes(setIdx);
                          const unitText =
                            log.measureType === WorkoutMeasureType.SECONDS
                              ? `${log.durationSeconds ?? 30}s`
                              : `${log.reps} reps`;
                          return (
                            <button
                              key={setIdx}
                              type="button"
                              aria-pressed={checked}
                              onClick={() => handleToggleSet(log, setIdx)}
                              className={cn(
                                "inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all focus-visible:ring-2 focus-visible:ring-lime-400 focus-visible:outline-none",
                                checked
                                  ? "border-lime-400 bg-lime-400 text-emerald-950 shadow-sm"
                                  : "border-border bg-accent/50 text-muted-foreground hover:border-lime-400/60 hover:text-foreground dark:bg-card"
                              )}
                            >
                              <span
                                className={cn(
                                  "flex size-3.5 items-center justify-center rounded border",
                                  checked
                                    ? "border-emerald-950/30 bg-emerald-950 text-lime-300"
                                    : "border-muted-foreground/40 bg-background"
                                )}
                              >
                                {checked && (
                                  <Check className="size-2.5 stroke-3" aria-hidden="true" />
                                )}
                              </span>
                              <span>
                                Set {setIdx + 1} · {unitText}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Sets & Reps Stepper Controls */}
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <div className="inline-flex items-center gap-1 rounded-2xl border border-border bg-accent/60 p-1 text-sm dark:bg-card">
                          <span className="px-1.5 text-xs font-semibold text-muted-foreground">
                            Sets
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Decrease sets for ${log.exerciseName}`}
                            onClick={() => handleAdjustVolume(log, -1, 0)}
                            className="size-10 rounded-xl hover:bg-card dark:hover:bg-accent"
                          >
                            <Minus className="size-4" aria-hidden="true" />
                          </Button>
                          <span className="min-w-5 text-center font-mono font-semibold">
                            {log.sets}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Increase sets for ${log.exerciseName}`}
                            onClick={() => handleAdjustVolume(log, 1, 0)}
                            className="size-10 rounded-xl hover:bg-card dark:hover:bg-accent"
                          >
                            <Plus className="size-4" aria-hidden="true" />
                          </Button>
                        </div>

                        <div className="inline-flex items-center gap-1 rounded-2xl border border-border bg-accent/60 p-1 text-sm dark:bg-card">
                          <span className="px-1.5 text-xs font-semibold text-muted-foreground">
                            Reps
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Decrease reps for ${log.exerciseName}`}
                            onClick={() => handleAdjustVolume(log, 0, -2)}
                            className="size-10 rounded-xl hover:bg-card dark:hover:bg-accent"
                          >
                            <Minus className="size-4" aria-hidden="true" />
                          </Button>
                          <span className="min-w-6.5 text-center font-mono font-semibold">
                            {log.reps}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Increase reps for ${log.exerciseName}`}
                            onClick={() => handleAdjustVolume(log, 0, 2)}
                            className="size-10 rounded-xl hover:bg-card dark:hover:bg-accent"
                          >
                            <Plus className="size-4" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Weekly Workout Schedule Planner */}
      <Card className="kcalio-card-enter min-w-0 rounded-3xl border border-border bg-card shadow-sm" style={{ animationDelay: "120ms" }}>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg font-bold text-foreground sm:text-xl">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-lime-400/25 text-emerald-700 dark:bg-lime-400/15 dark:text-lime-300"><CalendarDays className="size-4.5" aria-hidden="true" /></span>
              Weekly Workout Schedule
            </CardTitle>
            <CardDescription>
              Assign each day of the week to a workout split (e.g. Sunday Leg Day, Monday Chest Day, Friday Off).
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {todayScheduledDay && !todayScheduledDay.isRestDay && todayScheduledDay.split && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="min-h-11 rounded-xl px-4 font-semibold"
                onClick={async () => {
                  try {
                    const res = await addSplitRoutine({
                      date: selectedDate,
                      split: todayScheduledDay.split!,
                    }).unwrap();
                    toast.success(
                      `Loaded ${WORKOUT_SPLIT_META[todayScheduledDay.split!].label}: ${res.addedCount} added.`
                    );
                  } catch {
                    toast.error("Could not load today's scheduled split.");
                  }
                }}
              >
                Apply Today ({WEEKDAY_NAMES[todayDow]})
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              disabled={isSavingSchedule}
              onClick={() => void handleSaveWeeklySchedule()}
              className="kcalio-lime-glow min-h-11 rounded-xl bg-lime-400 px-4 font-bold text-emerald-950 hover:bg-lime-300"
            >
              {isSavingSchedule ? "Saving..." : "Save Weekly Schedule"}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {effectiveSchedule.map((day, dayIndex) => {
            const isToday = day.dayOfWeek === todayDow;
            const value = day.isRestDay || !day.split ? "OFF" : day.split;
            return (
              <div
                key={day.dayOfWeek}
                style={{ animationDelay: `${dayIndex * 50}ms`, animationFillMode: "backwards" }}
                className={cn(
                  "kcalio-card-enter kcalio-hover-lift min-w-0 space-y-2.5 rounded-2xl border p-3.5",
                  isToday
                    ? "border-lime-400 bg-lime-400/20 shadow-sm dark:bg-lime-400/10"
                    : "border-border bg-accent/50 hover:border-lime-400/50 dark:bg-card"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground">
                    {WEEKDAY_NAMES[day.dayOfWeek]}
                  </span>
                  {isToday && (
                    <Badge className="h-5 bg-lime-400 px-2 text-[10px] font-bold text-emerald-950 hover:bg-lime-400">Selected</Badge>
                  )}
                </div>
                <Select
                  value={value}
                  onValueChange={(nextVal) => {
                    const nextDays = effectiveSchedule.map((d) =>
                      d.dayOfWeek === day.dayOfWeek
                        ? {
                            ...d,
                            isRestDay: nextVal === "OFF",
                            split: nextVal === "OFF" ? null : (nextVal as WorkoutSplit),
                          }
                        : d
                    );
                    setScheduleDraft(nextDays);
                  }}
                >
                  <SelectTrigger className="min-h-11 w-full min-w-0 rounded-xl bg-background text-sm" aria-label={`${WEEKDAY_NAMES[day.dayOfWeek]} workout split`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="OFF">Off / Rest Day</SelectItem>
                    {WORKOUT_SPLIT_ORDER.filter((s) => s !== WorkoutSplit.CUSTOM).map((s) => (
                      <SelectItem key={s} value={s}>
                        {WORKOUT_SPLIT_META[s].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Customize Sets & Reps Modal when adding a catalog workout */}
      <Dialog
        open={Boolean(addingExercise)}
        onOpenChange={(open) => !open && setAddingExercise(null)}
      >
        <DialogContent className="max-w-[calc(100vw-2rem)] rounded-3xl border-border bg-card sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Customize &amp; Add to Schedule</DialogTitle>
            <DialogDescription>
              Set your custom sets and {addingExercise?.measureType === WorkoutMeasureType.SECONDS ? "duration (seconds)" : "reps"} for{" "}
              <span className="font-semibold text-foreground">{addingExercise?.name}</span>.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmAddCatalogExercise} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="add-custom-sets">Sets</Label>
                <Input
                  id="add-custom-sets"
                  type="number"
                  min={1}
                  max={30}
                  value={customSets}
                  onChange={(e) => setCustomSets(e.target.value)}
                  required
                  className="h-11 rounded-xl bg-background font-mono"
                />
              </div>
              {addingExercise?.measureType === WorkoutMeasureType.SECONDS ? (
                <div className="space-y-1.5">
                  <Label htmlFor="add-custom-duration">Seconds per set</Label>
                  <Input
                    id="add-custom-duration"
                    type="number"
                    min={5}
                    max={3600}
                    value={customDuration}
                    onChange={(e) => setCustomDuration(e.target.value)}
                    required
                    className="h-11 rounded-xl bg-background font-mono"
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="add-custom-reps">Reps per set</Label>
                  <Input
                    id="add-custom-reps"
                    type="number"
                    min={1}
                    max={500}
                    value={customReps}
                    onChange={(e) => setCustomReps(e.target.value)}
                    required
                    className="h-11 rounded-xl bg-background font-mono"
                  />
                </div>
              )}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddingExercise(null)}
                className="min-h-11 rounded-xl px-4 font-semibold"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isAddingExercise} className="kcalio-lime-glow min-h-11 rounded-xl bg-lime-400 px-4 font-bold text-emerald-950 hover:bg-lime-300">
                {isAddingExercise ? "Adding..." : "Add to Daily Schedule"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
