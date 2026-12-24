"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import dynamic from "next/dynamic";
import {
  Activity,
  CalendarDays,
  Loader2,
  Ruler,
  Save,
  Scale,
  Trash2,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { AnimatedCounter } from "@/components/dashboard/AnimatedCounter";
import { HumanArchitectureCard } from "@/components/dashboard/HumanArchitectureCard";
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
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { useTranslation } from "@/i18n/I18nProvider";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  calculateAgeFromDateString,
  calculateBmi,
  calculateBmr,
  cn,
  formatKcal,
  getBmiInsight,
  getTodayDateKey,
} from "@/lib/utils";
import { upsertBodyMetricSchema } from "@/lib/validations";
import { useAppSelector } from "@/store";
import { useGetDashboardStatsQuery } from "@/store/api/dashboardApi";
import {
  useDeleteBodyMetricMutation,
  useGetBodyMetricsQuery,
  useUpsertBodyMetricMutation,
} from "@/store/api/metricsApi";
import { MetricRange, Role } from "@/types/enum";
import type { BodyMetricLog } from "@/types/metrics";

const emptySubscribe = () => () => {};

const BodyMetricsChart = dynamic(
  () =>
    import("@/components/dashboard/BodyMetricsChart").then(
      (mod) => mod.BodyMetricsChart
    ),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[250px] w-full rounded-xl" />,
  }
);

const RANGE_OPTIONS: Array<{ value: MetricRange; label: string }> = [
  { value: MetricRange.D7, label: "Last 7 Days" },
  { value: MetricRange.D30, label: "Last 30 Days" },
  { value: MetricRange.D90, label: "Last 90 Days" },
  { value: MetricRange.ALL, label: "All Time" },
];

export function BodyMetricsView() {
  const user = useAppSelector((state) => state.user.user);
  if (user?.role === Role.ADMIN) {
    return (
      <Card className="rounded-3xl border-border/70 bg-card shadow-xs">
        <CardHeader>
          <CardTitle>Admin Monitoring Mode</CardTitle>
          <CardDescription>
            Administrators monitor the platform and do not track personal body metrics.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }
  return <BodyMetricsContent />;
}

function BodyMetricsContent() {
  const user = useAppSelector((state) => state.user.user);
  const { t } = useTranslation();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const todayKey = getTodayDateKey(user?.timezone);

  const [range, setRange] = useState<MetricRange>(MetricRange.D30);
  const [dateDraft, setDateDraft] = useState<string | null>(null);
  const [weightDraft, setWeightDraft] = useState<string | null>(null);
  const [heightDraft, setHeightDraft] = useState<string | null>(null);
  const date = dateDraft ?? todayKey;
  const weightInput =
    weightDraft ??
    (user?.weight !== null && user?.weight !== undefined
      ? String(user.weight)
      : "");
  const heightInput =
    heightDraft ??
    (user?.height !== null && user?.height !== undefined
      ? String(user.height)
      : "");
  const setDate = setDateDraft;
  const setWeightInput = setWeightDraft;
  const setHeightInput = setHeightDraft;
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<BodyMetricLog | null>(null);

  const {
    data: history,
    isFetching: isHistoryLoading,
    isError: isHistoryError,
    refetch: refetchHistory,
  } = useGetBodyMetricsQuery({ range });
  const { data: todayStats } = useGetDashboardStatsQuery({ date: todayKey });
  const [upsertMetric, { isLoading: isSaving }] = useUpsertBodyMetricMutation();
  const [deleteMetric, { isLoading: isDeleting }] = useDeleteBodyMetricMutation();

  const entries = history?.entries ?? [];
  const summary = history?.summary;

  const parsedWeight = Number(weightInput);
  const parsedHeight = Number(heightInput);
  const validWeight =
    Number.isFinite(parsedWeight) && parsedWeight >= 20 && parsedWeight <= 400
      ? parsedWeight
      : (user?.weight ?? null);
  const validHeight =
    Number.isFinite(parsedHeight) && parsedHeight >= 50 && parsedHeight <= 260
      ? parsedHeight
      : (user?.height ?? null);

  const computedAge =
    user?.age ?? calculateAgeFromDateString(user?.dateOfBirth ?? null);
  const liveBmi = calculateBmi(validWeight, validHeight);
  const liveBmr = calculateBmr({
    weightKg: validWeight,
    heightCm: validHeight,
    age: computedAge,
    gender: user?.gender ?? null,
  });
  const bmiInsight = getBmiInsight(liveBmi);

  const chartData = entries.map((entry) => ({
    ...entry,
    shortLabel: entry.date.slice(5),
  }));

  async function handleSaveMetric(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    const parsed = upsertBodyMetricSchema.safeParse({
      date,
      weight: weightInput,
      height: heightInput,
      notes: notes.trim() || undefined,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Check your inputs.");
      return;
    }

    try {
      await upsertMetric(parsed.data).unwrap();
      toast.success(`Saved body check-in for ${parsed.data.date}.`);
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string } };
      setFormError(
        apiErr?.data?.message || "Failed to save daily weight & height."
      );
    }
  }

  function loadEntryIntoEditor(entry: BodyMetricLog) {
    setDate(entry.date);
    setWeightInput(String(entry.weight));
    setHeightInput(String(entry.height));
    setNotes(entry.notes ?? "");
    setFormError(null);
  }

  async function confirmDeleteEntry() {
    if (!pendingDelete) return;
    try {
      await deleteMetric(pendingDelete.id).unwrap();
      toast.success(`Removed body log from ${pendingDelete.date}.`);
      setPendingDelete(null);
    } catch {
      toast.error("Could not delete metric entry.");
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Body Architecture &amp; Measurement History
          </h1>
          <p className="text-sm text-muted-foreground">
            Update daily weight and height, inspect your live biomechanical body
            model, and track trends across any timeframe.
          </p>
        </div>

        <div
          className="inline-flex flex-wrap gap-1 rounded-xl border border-border/70 bg-muted/40 p-1"
          role="group"
          aria-label="History timeframe filter"
        >
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setRange(opt.value)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                range === opt.value
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="kcalio-card-enter border-border/70 bg-card shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">
                Latest Logged Weight
              </p>
              <Scale className="size-4 text-emerald-500" aria-hidden="true" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold tracking-tight tabular-nums">
                {summary?.latestWeight !== null &&
                summary?.latestWeight !== undefined
                  ? `${summary.latestWeight.toFixed(1)} kg`
                  : user?.weight
                    ? `${user.weight.toFixed(1)} kg`
                    : "—"}
              </span>
              {summary?.weightChange !== null &&
                summary?.weightChange !== undefined && (
                  <Badge
                    variant="outline"
                    className={cn(
                      "gap-1 font-mono text-[11px]",
                      summary.weightChange <= 0
                        ? "border-emerald-500/30 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                        : "border-amber-500/30 bg-amber-500/12 text-amber-600 dark:text-amber-400"
                    )}
                  >
                    {summary.weightChange <= 0 ? (
                      <TrendingDown className="size-3" aria-hidden="true" />
                    ) : (
                      <TrendingUp className="size-3" aria-hidden="true" />
                    )}
                    {summary.weightChange > 0 ? "+" : ""}
                    {summary.weightChange} kg
                  </Badge>
                )}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Range: {summary?.minWeight ?? "—"} – {summary?.maxWeight ?? "—"} kg
            </p>
          </CardContent>
        </Card>

        <Card className="kcalio-card-enter border-border/70 bg-card shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">
                Latest Stature Height
              </p>
              <Ruler className="size-4 text-sky-500" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums">
              {summary?.latestHeight !== null &&
              summary?.latestHeight !== undefined
                ? `${summary.latestHeight.toFixed(1)} cm`
                : user?.height
                  ? `${user.height.toFixed(1)} cm`
                  : "—"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Change in period:{" "}
              {summary?.heightChange !== null &&
              summary?.heightChange !== undefined
                ? `${summary.heightChange > 0 ? "+" : ""}${summary.heightChange} cm`
                : "0 cm"}
            </p>
          </CardContent>
        </Card>

        <Card className="kcalio-card-enter border-border/70 bg-card shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">
                Live BMI Preview
              </p>
              <Activity className="size-4 text-violet-500" aria-hidden="true" />
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="text-2xl font-bold tracking-tight tabular-nums">
                {liveBmi ?? "—"}
              </span>
              <Badge
                variant="outline"
                className={cn("text-[11px]", bmiInsight.badgeClass)}
              >
                {bmiInsight.category}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Healthy adult target: 18.5 – 24.9
            </p>
          </CardContent>
        </Card>

        <Card className="kcalio-card-enter border-border/70 bg-card shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">
                {t("body.goalWeight")}
              </p>
              <CalendarDays className="size-4 text-amber-500" aria-hidden="true" />
            </div>
            {user?.targetWeight ? (
              (() => {
                const currentW = summary?.latestWeight ?? user.weight;
                const diff =
                  currentW !== null && currentW !== undefined
                    ? Number((currentW - user.targetWeight).toFixed(1))
                    : null;
                const absDiff = diff !== null ? Math.abs(diff) : null;
                const isAtGoal = absDiff !== null && absDiff <= 0.3;
                return (
                  <>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="text-2xl font-bold tracking-tight tabular-nums">
                        {user.targetWeight.toFixed(1)} kg
                      </span>
                      <StatusBadge
                        tone={isAtGoal ? "success" : "info"}
                        label={
                          isAtGoal
                            ? t("body.atGoal")
                            : absDiff !== null
                              ? `${absDiff} kg ${
                                  diff! > 0
                                    ? t("body.remainingToLose")
                                    : t("body.remainingToGain")
                                }`
                              : t("body.goalWeight")
                        }
                      />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      BMR: {liveBmr ? `${liveBmr} kcal` : "—"} · {summary?.totalEntries ?? 0} log(s)
                    </p>
                  </>
                );
              })()
            ) : (
              <>
                <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums">
                  {liveBmr ? <AnimatedCounter value={liveBmr} suffix=" kcal" /> : "—"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("body.setTarget")} · {summary?.totalEntries ?? 0} log(s)
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Main Responsive Split: Daily Check-In + Human Architecture Blueprint */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="kcalio-card-enter border-border/70 bg-card shadow-xs lg:col-span-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Scale className="size-4 text-primary" aria-hidden="true" />
              Log Daily Weight &amp; Height
            </CardTitle>
            <CardDescription>
              Log or update measurements for any day. Latest entries sync
              automatically with your profile.
            </CardDescription>
          </CardHeader>

          <form onSubmit={handleSaveMetric}>
            <CardContent className="space-y-4">
              {formError && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                >
                  {formError}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="metric-date">Measurement Date</Label>
                <Input
                  id="metric-date"
                  type="date"
                  max={todayKey}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="metric-weight">Weight (kg)</Label>
                  <Input
                    id="metric-weight"
                    type="number"
                    min={20}
                    max={400}
                    step="0.1"
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="metric-height">Height (cm)</Label>
                  <Input
                    id="metric-height"
                    type="number"
                    min={50}
                    max={260}
                    step="0.5"
                    value={heightInput}
                    onChange={(e) => setHeightInput(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="metric-notes">Notes (optional)</Label>
                <Input
                  id="metric-notes"
                  placeholder="Morning weigh-in, post-workout, etc."
                  maxLength={300}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <Button
                type="submit"
                disabled={isSaving}
                className="w-full gap-2"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Saving Check-In...
                  </>
                ) : (
                  <>
                    <Save className="size-4" aria-hidden="true" />
                    Save Daily Check-In
                  </>
                )}
              </Button>
            </CardContent>
          </form>
        </Card>

        <HumanArchitectureCard
          className="lg:col-span-8"
          weightKg={validWeight}
          heightCm={validHeight}
          age={computedAge}
          gender={user?.gender ?? null}
          dailyCalorieGoal={user?.dailyCalorieGoal ?? 2000}
          caloriesBurnedToday={todayStats?.caloriesBurnedToday ?? 0}
        />
      </div>

      {/* Trend Chart */}
      <Card className="kcalio-card-enter border-border/70 bg-card shadow-xs">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">
            Weight &amp; Stature Trajectory
          </CardTitle>
          <CardDescription>
            Visual history across{" "}
            {RANGE_OPTIONS.find((r) => r.value === range)?.label}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isHistoryError ? (
            <QueryErrorState
              title="Unable to load body metrics"
              onRetry={() => void refetchHistory()}
              compact
            />
          ) : isHistoryLoading && entries.length === 0 ? (
            <Skeleton className="h-[250px] w-full rounded-xl" />
          ) : entries.length === 0 ? (
            <div className="flex h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-border p-4 text-center">
              <Scale
                className="mb-2 size-8 text-muted-foreground/60"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-foreground">
                No measurements logged in this range yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Save your first daily check-in above to plot your trajectory.
              </p>
            </div>
          ) : !mounted ? (
            <Skeleton className="h-[250px] w-full rounded-xl" />
          ) : (
            <BodyMetricsChart data={chartData} />
          )}
        </CardContent>
      </Card>

      {/* History Log Table (Desktop) & Cards (Mobile) */}
      <Card className="border-border/70 bg-card shadow-xs">
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Recorded Measurement History ({entries.length})
          </CardTitle>
          <CardDescription>
            Click any record to load its date into the editor for quick updates
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isHistoryError ? (
            <QueryErrorState
              title="Unable to load measurement history"
              onRetry={() => void refetchHistory()}
              compact
            />
          ) : entries.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No measurement records found for the selected timeframe.
            </p>
          ) : (
            <>
              <div className="hidden overflow-x-auto rounded-xl border border-border/70 md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead scope="col">Date</TableHead>
                      <TableHead scope="col" className="text-right">
                        Weight
                      </TableHead>
                      <TableHead scope="col" className="text-right">
                        Height
                      </TableHead>
                      <TableHead scope="col" className="text-right">
                        BMI
                      </TableHead>
                      <TableHead scope="col" className="text-right">
                        BMR
                      </TableHead>
                      <TableHead scope="col">Notes</TableHead>
                      <TableHead scope="col" className="text-right">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[...entries].reverse().map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className="font-mono text-xs font-medium">
                          {entry.date}
                        </TableCell>
                        <TableCell className="text-right font-mono font-semibold text-foreground">
                          {entry.weight.toFixed(1)} kg
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          {entry.height.toFixed(1)} cm
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          {entry.bmi}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs text-muted-foreground">
                          {entry.bmr ? `${formatKcal(entry.bmr)} kcal` : "—"}
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate text-xs text-muted-foreground">
                          {entry.notes || "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => loadEntryIntoEditor(entry)}
                            >
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Delete body measurement on ${entry.date}`}
                              onClick={() => setPendingDelete(entry)}
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="size-3.5" aria-hidden="true" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="space-y-3 md:hidden">
                {[...entries].reverse().map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-xl border border-border/70 bg-muted/20 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-foreground">
                        {entry.date}
                      </span>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => loadEntryIntoEditor(entry)}
                          className="h-7 px-2.5 text-xs"
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete body measurement on ${entry.date}`}
                          onClick={() => setPendingDelete(entry)}
                          className="text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <p className="text-[11px] text-muted-foreground">Weight</p>
                        <p className="font-mono font-semibold">
                          {entry.weight.toFixed(1)} kg
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-muted-foreground">Height</p>
                        <p className="font-mono font-semibold">
                          {entry.height.toFixed(1)} cm
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-muted-foreground">BMI / BMR</p>
                        <p className="font-mono font-semibold">
                          {entry.bmi} · {entry.bmr ? `${formatKcal(entry.bmr)}` : "—"}
                        </p>
                      </div>
                    </div>
                    {entry.notes && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        {entry.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Confirm Delete */}
      <Dialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Remove measurement check-in?</DialogTitle>
            <DialogDescription>
              Delete body record from{" "}
              <span className="font-semibold text-foreground">
                {pendingDelete?.date}
              </span>{" "}
              ({pendingDelete?.weight} kg, {pendingDelete?.height} cm)?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPendingDelete(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isDeleting}
              onClick={confirmDeleteEntry}
            >
              {isDeleting ? "Removing..." : "Delete Record"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
