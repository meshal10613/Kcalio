"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkoutAnimationFigure } from "@/components/workouts/WorkoutAnimationFigure";
import {
  WORKOUT_ANIMATION_OPTIONS,
  WORKOUT_SPLIT_META,
  WORKOUT_SPLIT_ORDER,
  calculateWorkoutCalories,
  cn,
  formatKcal,
  getTodayDateKey,
  parseCalendarDate,
  toDateKey,
} from "@/lib/utils";
import { createWorkoutExerciseSchema } from "@/lib/validations";
import {
  useAddSplitRoutineToDayMutation,
  useCreateWorkoutExerciseMutation,
  useCreateWorkoutLogMutation,
  useDeleteWorkoutExerciseMutation,
  useDeleteWorkoutLogMutation,
  useGetDailyWorkoutsQuery,
  useGetWorkoutExercisesQuery,
  useUpdateWorkoutLogMutation,
} from "@/store/api/workoutsApi";
import type { WorkoutAnimationKey, WorkoutSplit } from "@/types/enum";
import type { WorkoutExercise, WorkoutLog } from "@/types/workout";

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const base = parseCalendarDate(dateKey);
  return toDateKey(new Date(base.getTime() + deltaDays * 86_400_000));
}

export function WorkoutsView() {
  const todayKey = getTodayDateKey();
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [selectedSplit, setSelectedSplit] = useState<WorkoutSplit | "ALL">(
    "CHEST_DAY"
  );
  const [customSplitFilter, setCustomSplitFilter] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  // Custom Exercise Modal Form State
  const [newName, setNewName] = useState("");
  const [newSplit, setNewSplit] = useState<WorkoutSplit>("CHEST_DAY");
  const [newCustomSplitName, setNewCustomSplitName] = useState("");
  const [newMuscle, setNewMuscle] = useState("");
  const [newSets, setNewSets] = useState("4");
  const [newReps, setNewReps] = useState("12");
  const [newKcalPerSet, setNewKcalPerSet] = useState("20");
  const [newAnimKey, setNewAnimKey] = useState<WorkoutAnimationKey>("pushup");
  const [formError, setFormError] = useState<string | null>(null);

  const { data: libraryData, isLoading: isLibraryLoading } =
    useGetWorkoutExercisesQuery();
  const { data: dailyData, isFetching: isDailyLoading } =
    useGetDailyWorkoutsQuery({ date: selectedDate });

  const [addSplitRoutine, { isLoading: isAddingSplit }] =
    useAddSplitRoutineToDayMutation();
  const [createWorkoutLog, { isLoading: isAddingExercise }] =
    useCreateWorkoutLogMutation();
  const [updateWorkoutLog] = useUpdateWorkoutLogMutation();
  const [deleteWorkoutLog] = useDeleteWorkoutLogMutation();
  const [createExercise, { isLoading: isCreatingPreset }] =
    useCreateWorkoutExerciseMutation();
  const [deleteExercise] = useDeleteWorkoutExerciseMutation();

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
      if (selectedSplit === "CUSTOM" && customSplitFilter.trim()) {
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
          selectedSplit === "CUSTOM" && customSplitFilter.trim()
            ? customSplitFilter.trim()
            : undefined,
      }).unwrap();
      toast.success(
        `Added ${res.addedCount} ${WORKOUT_SPLIT_META[selectedSplit].label} exercise(s) to ${selectedDate}.`
      );
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string } };
      toast.error(
        apiErr?.data?.message ||
          "No exercises match that split yet. Create one first!"
      );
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
        kcalPerSet: ex.kcalPerSet,
        animationKey: ex.animationKey,
        completed: false,
      }).unwrap();
      toast.success(`Added ${ex.name} to ${selectedDate}.`);
    } catch {
      toast.error("Failed to add workout to today's list.");
    }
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
    try {
      await deleteWorkoutLog(id).unwrap();
      toast.success(`Removed ${name} from ${selectedDate}.`);
    } catch {
      toast.error("Could not remove exercise.");
    }
  }

  async function handleCreatePreset(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    const parsed = createWorkoutExerciseSchema.safeParse({
      name: newName,
      split: newSplit,
      customSplitName:
        newSplit === "CUSTOM" ? newCustomSplitName.trim() || undefined : undefined,
      targetMuscle: newMuscle,
      defaultSets: newSets,
      defaultReps: newReps,
      kcalPerSet: newKcalPerSet,
      animationKey: newAnimKey,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Check exercise details.");
      return;
    }

    try {
      await createExercise(parsed.data).unwrap();
      toast.success(`Saved "${parsed.data.name}" to your workout library.`);
      setSelectedSplit(parsed.data.split);
      if (parsed.data.split === "CUSTOM" && parsed.data.customSplitName) {
        setCustomSplitFilter(parsed.data.customSplitName);
      }
      setCreateOpen(false);
      setNewName("");
      setNewMuscle("");
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string } };
      setFormError(apiErr?.data?.message || "Could not create workout preset.");
    }
  }

  async function handleDeletePreset(ex: WorkoutExercise) {
    try {
      await deleteExercise(ex.id).unwrap();
      toast.success(`Removed preset "${ex.name}".`);
    } catch {
      toast.error("Could not delete workout preset.");
    }
  }

  const previewBurn = calculateWorkoutCalories(
    Number(newSets) || 1,
    Number(newReps) || 12,
    Number(newKcalPerSet) || 15
  );

  return (
    <div className="space-y-6">
      {/* Page Header & Date Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Workouts &amp; Daily Calorie Burn Studio
          </h1>
          <p className="text-sm text-muted-foreground">
            Customize Chest Day, Leg Day, Full Body, or your own split—check off
            completed exercises to count calorie burn directly on your dashboard.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl border border-border/70 bg-card p-1 shadow-2xs">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Previous day"
              onClick={() => setSelectedDate((d) => shiftDateKey(d, -1))}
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
                  if (e.target.value) setSelectedDate(e.target.value);
                }}
                className="h-7 w-[132px] border-0 bg-transparent px-1 font-mono text-xs shadow-none focus-visible:ring-0"
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Next day"
              onClick={() => setSelectedDate((d) => shiftDateKey(d, 1))}
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          </div>

          {selectedDate !== todayKey && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSelectedDate(todayKey)}
            >
              Today
            </Button>
          )}
        </div>
      </div>

      {/* Animated Daily Calorie Burn Summary Banner */}
      <Card className="kcalio-card-enter overflow-hidden border-border/70 bg-gradient-to-r from-card via-card to-emerald-500/5 shadow-xs">
        <CardContent className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3 sm:items-center">
          <div className="flex items-center gap-3.5">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Flame className="size-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Verified Burned ({selectedDate})
              </p>
              <p className="text-2xl font-bold tracking-tight text-emerald-600 tabular-nums dark:text-emerald-400">
                <AnimatedCounter value={summary.totalBurnedKcal} suffix=" kcal" />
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
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                style={{ width: `${completionPercent}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
            <div className="text-left sm:text-right">
              <p className="text-xs text-muted-foreground">Planned Routine Total</p>
              <p className="font-mono text-sm font-semibold text-foreground">
                {formatKcal(summary.totalPlannedKcal)} kcal
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => setCreateOpen(true)}
              className="gap-1.5"
            >
              <Plus className="size-4" aria-hidden="true" />
              Custom Exercise
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Personalized Split Selector & Quick Library */}
      <Card className="border-border/70 bg-card shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Dumbbell className="size-4 text-primary" aria-hidden="true" />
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
                className="gap-1.5"
              >
                {isAddingSplit ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
                )}
                Add Full {WORKOUT_SPLIT_META[selectedSplit].shortLabel} Split
              </Button>
            )}
          </div>

          <div
            className="mt-2 flex flex-wrap gap-1.5"
            role="tablist"
            aria-label="Workout split selector"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedSplit === "ALL"}
              onClick={() => setSelectedSplit("ALL")}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                selectedSplit === "ALL"
                  ? "border-primary/40 bg-primary/15 text-primary"
                  : "border-border/70 bg-muted/30 text-muted-foreground hover:text-foreground"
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
                    "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    active
                      ? "border-primary/40 bg-primary/15 text-primary"
                      : "border-border/70 bg-muted/30 text-muted-foreground hover:text-foreground"
                  )}
                >
                  {meta.label}
                </button>
              );
            })}
          </div>

          {selectedSplit === "CUSTOM" && (
            <div className="mt-3 max-w-xs">
              <Input
                placeholder="Filter by your custom split name..."
                value={customSplitFilter}
                onChange={(e) => setCustomSplitFilter(e.target.value)}
                className="h-8 text-xs"
              />
            </div>
          )}
        </CardHeader>

        <CardContent>
          {isLibraryLoading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-24 rounded-xl" />
              <Skeleton className="h-24 rounded-xl" />
              <Skeleton className="h-24 rounded-xl" />
            </div>
          ) : filteredLibrary.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-4 py-8 text-center">
              <p className="text-sm font-medium text-foreground">
                No exercises saved in this split yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Create a custom exercise preset with your sets, reps, and burn rate.
              </p>
              <Button
                type="button"
                size="sm"
                className="mt-3 gap-1.5"
                onClick={() => {
                  if (selectedSplit !== "ALL") setNewSplit(selectedSplit);
                  setCreateOpen(true);
                }}
              >
                <Plus className="size-4" aria-hidden="true" />
                Add Exercise Preset
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredLibrary.map((ex) => {
                const splitMeta = WORKOUT_SPLIT_META[ex.split];
                const estBurn = calculateWorkoutCalories(
                  ex.defaultSets,
                  ex.defaultReps,
                  ex.kcalPerSet
                );
                return (
                  <div
                    key={ex.id}
                    className="flex items-center gap-3 rounded-2xl border border-border/70 bg-muted/20 p-3 transition-colors hover:border-primary/40"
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
                          ~{estBurn} kcal
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm font-semibold text-foreground">
                        {ex.name}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {ex.defaultSets} sets × {ex.defaultReps} reps ·{" "}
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
                      >
                        <Plus className="size-4" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete preset ${ex.name}`}
                        onClick={() => handleDeletePreset(ex)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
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
            <h2 className="text-base font-semibold text-foreground">
              Today&apos;s Active Checklist ({logs.length})
            </h2>
            <p className="text-xs text-muted-foreground">
              Adjust sets or reps anytime and click the checkmark to count burned
              calories toward today&apos;s energy balance
            </p>
          </div>
        </div>

        {isDailyLoading && logs.length === 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Skeleton className="h-36 rounded-2xl" />
            <Skeleton className="h-36 rounded-2xl" />
          </div>
        ) : logs.length === 0 ? (
          <Card className="border-dashed border-border bg-card/60">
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
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {logs.map((log) => {
              const splitMeta = WORKOUT_SPLIT_META[log.split];
              return (
                <Card
                  key={log.id}
                  className={cn(
                    "kcalio-card-enter overflow-hidden border transition-all duration-200",
                    log.completed
                      ? "border-emerald-500/45 bg-emerald-500/[0.04] shadow-xs"
                      : "border-border/70 bg-card shadow-xs"
                  )}
                >
                  <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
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
                          "flex size-10 shrink-0 items-center justify-center rounded-xl border-2 transition-all",
                          log.completed
                            ? "border-emerald-500 bg-emerald-500 text-white shadow-sm"
                            : "border-border bg-background text-muted-foreground hover:border-primary hover:text-primary"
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
                              "mt-1 truncate text-sm font-bold",
                              log.completed
                                ? "text-emerald-700 dark:text-emerald-300"
                                : "text-foreground"
                            )}
                          >
                            {log.exerciseName}
                          </h3>
                          <p className="truncate text-xs text-muted-foreground">
                            {log.targetMuscle}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-0.5 font-mono text-xs font-semibold text-amber-700 dark:text-amber-300">
                            <Flame className="size-3" aria-hidden="true" />
                            {log.caloriesBurned} kcal
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Remove ${log.exerciseName}`}
                            onClick={() =>
                              handleDeleteLog(log.id, log.exerciseName)
                            }
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>

                      {/* Sets & Reps Stepper Controls */}
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <div className="inline-flex items-center gap-1 rounded-lg border border-border/70 bg-muted/30 px-1.5 py-1 text-xs">
                          <span className="px-1 text-[11px] text-muted-foreground">
                            Sets
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Decrease sets for ${log.exerciseName}`}
                            onClick={() => handleAdjustVolume(log, -1, 0)}
                            className="size-6"
                          >
                            <Minus className="size-3" aria-hidden="true" />
                          </Button>
                          <span className="min-w-[20px] text-center font-mono font-semibold">
                            {log.sets}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Increase sets for ${log.exerciseName}`}
                            onClick={() => handleAdjustVolume(log, 1, 0)}
                            className="size-6"
                          >
                            <Plus className="size-3" aria-hidden="true" />
                          </Button>
                        </div>

                        <div className="inline-flex items-center gap-1 rounded-lg border border-border/70 bg-muted/30 px-1.5 py-1 text-xs">
                          <span className="px-1 text-[11px] text-muted-foreground">
                            Reps
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Decrease reps for ${log.exerciseName}`}
                            onClick={() => handleAdjustVolume(log, 0, -2)}
                            className="size-6"
                          >
                            <Minus className="size-3" aria-hidden="true" />
                          </Button>
                          <span className="min-w-[26px] text-center font-mono font-semibold">
                            {log.reps}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Increase reps for ${log.exerciseName}`}
                            onClick={() => handleAdjustVolume(log, 0, 2)}
                            className="size-6"
                          >
                            <Plus className="size-3" aria-hidden="true" />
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

      {/* Custom Exercise / Personalized Split Creator Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Custom Workout Exercise</DialogTitle>
            <DialogDescription>
              Build personalized movements for Chest Day, Leg Day, Full Body, or
              your own custom workout split.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreatePreset} className="space-y-4">
            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {formError}
              </div>
            )}

            <div className="flex items-center gap-4 rounded-xl border border-border/70 bg-muted/25 p-3">
              <WorkoutAnimationFigure animationKey={newAnimKey} size="lg" />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Live Animation Preview
                </p>
                <p className="text-sm font-semibold text-foreground">
                  Estimated Burn: {formatKcal(previewBurn)} kcal
                </p>
                <p className="text-xs text-muted-foreground">
                  {newSets} sets × {newReps} reps at {newKcalPerSet} kcal/set base
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="custom-ex-name">Exercise Name</Label>
                <Input
                  id="custom-ex-name"
                  placeholder="e.g. Cable Chest Fly or Romanian Deadlift"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="custom-ex-split">Workout Split</Label>
                <Select
                  value={newSplit}
                  onValueChange={(val) => setNewSplit(val as WorkoutSplit)}
                >
                  <SelectTrigger id="custom-ex-split">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {WORKOUT_SPLIT_ORDER.map((splitKey) => (
                      <SelectItem key={splitKey} value={splitKey}>
                        {WORKOUT_SPLIT_META[splitKey].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="custom-ex-anim">Animation Figure</Label>
                <Select
                  value={newAnimKey}
                  onValueChange={(val) =>
                    setNewAnimKey(val as WorkoutAnimationKey)
                  }
                >
                  <SelectTrigger id="custom-ex-anim">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {WORKOUT_ANIMATION_OPTIONS.map((opt) => (
                      <SelectItem key={opt.key} value={opt.key}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {newSplit === "CUSTOM" && (
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="custom-split-label">Custom Split Label</Label>
                  <Input
                    id="custom-split-label"
                    placeholder="e.g. Home Upper Blast, Friday Conditioning"
                    value={newCustomSplitName}
                    onChange={(e) => setNewCustomSplitName(e.target.value)}
                  />
                </div>
              )}

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="custom-ex-muscle">Target Muscle Group</Label>
                <Input
                  id="custom-ex-muscle"
                  placeholder="e.g. Inner Chest, Quads & Glutes"
                  value={newMuscle}
                  onChange={(e) => setNewMuscle(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="custom-ex-sets">Default Sets</Label>
                <Input
                  id="custom-ex-sets"
                  type="number"
                  min={1}
                  max={30}
                  value={newSets}
                  onChange={(e) => setNewSets(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="custom-ex-reps">Default Reps</Label>
                <Input
                  id="custom-ex-reps"
                  type="number"
                  min={1}
                  max={500}
                  value={newReps}
                  onChange={(e) => setNewReps(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="custom-ex-kcal">
                  Base Calories Burned per Set (kcal at 12 reps)
                </Label>
                <Input
                  id="custom-ex-kcal"
                  type="number"
                  min={1}
                  max={250}
                  value={newKcalPerSet}
                  onChange={(e) => setNewKcalPerSet(e.target.value)}
                  required
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isCreatingPreset}>
                {isCreatingPreset ? "Saving..." : "Save Exercise Preset"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
