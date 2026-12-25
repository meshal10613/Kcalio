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
import { BodyMetricsChartSkeleton } from "@/components/skeletons/PageSkeletons";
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
    loading: () => <Skeleton className="h-62.5 w-full rounded-xl" />,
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
      <Card className="kcalio-page-enter min-w-0 rounded-3xl border border-border bg-card shadow-sm">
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
  const [pendingDelete, setPendingDelete] = useState<BodyMetricLog | null>(null);

  const {
    data: history,
    isLoading: isHistoryLoading,
    isFetching: isHistoryFetching,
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

    const parsed = upsertBodyMetricSchema.safeParse({
      date,
      weight: weightInput,
      height: heightInput,
      notes: notes.trim() || undefined,
    });

    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Check your inputs.");
      return;
    }

    try {
      await upsertMetric(parsed.data).unwrap();
      toast.success(`Saved body check-in for ${parsed.data.date}.`);
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string } };
      toast.error(
        apiErr?.data?.message || "Failed to save daily weight & height."
      );
    }
  }

  function loadEntryIntoEditor(entry: BodyMetricLog) {
    setDate(entry.date);
    setWeightInput(String(entry.weight));
    setHeightInput(String(entry.height));
    setNotes(entry.notes ?? "");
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
    <div className="kcalio-page-enter mx-auto w-full max-w-[1600px] min-w-0 space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-balance text-foreground sm:text-4xl">
            {t("body.title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground sm:text-base">
            {t("body.subtitle")}
          </p>
        </div>

        <div
          className="kcalio-no-scrollbar -mx-1 flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-border bg-accent/70 p-1 px-1 dark:bg-card sm:mx-0 sm:inline-flex"
          role="group"
          aria-label="History timeframe filter"
        >
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              aria-pressed={range === opt.value}
              onClick={() => setRange(opt.value)}
              className={cn(
                "min-h-10 shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-all focus-visible:ring-2 focus-visible:ring-lime-400 focus-visible:outline-none sm:px-4 sm:text-sm",
                range === opt.value
                  ? "kcalio-lime-glow bg-lime-400 text-emerald-950 shadow-sm"
                  : "text-muted-foreground hover:bg-card hover:text-foreground"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Card className="kcalio-card-enter kcalio-hover-lift h-full min-w-0 rounded-3xl border border-border bg-card shadow-sm hover:border-lime-400/60" style={{ animationFillMode: "backwards" }}>
          <CardContent className="flex h-full flex-col p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <p className="pt-1 text-xs font-semibold text-muted-foreground sm:text-sm">
                Latest Logged Weight
              </p>
              <span className="hidden size-10 shrink-0 items-center justify-center rounded-2xl min-[420px]:flex bg-lime-400/25 text-emerald-700 dark:bg-lime-400/15 dark:text-lime-300 sm:size-11"><Scale className="size-5" aria-hidden="true" /></span>
            </div>
            <div className="mt-2 flex flex-wrap items-baseline gap-2">
              <span className="text-2xl font-extrabold tracking-tight break-words text-foreground tabular-nums sm:text-3xl">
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

        <Card className="kcalio-card-enter kcalio-hover-lift h-full min-w-0 rounded-3xl border border-border bg-card shadow-sm hover:border-lime-400/60" style={{ animationDelay: "60ms", animationFillMode: "backwards" }}>
          <CardContent className="flex h-full flex-col p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <p className="pt-1 text-xs font-semibold text-muted-foreground sm:text-sm">
                Latest Stature Height
              </p>
              <span className="hidden size-10 shrink-0 items-center justify-center rounded-2xl min-[420px]:flex bg-sky-500/15 text-sky-600 dark:text-sky-300 sm:size-11"><Ruler className="size-5" aria-hidden="true" /></span>
            </div>
            <p className="mt-2 text-2xl font-extrabold tracking-tight break-words text-foreground tabular-nums sm:text-3xl">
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

        <Card className="kcalio-card-enter kcalio-hover-lift h-full min-w-0 rounded-3xl border border-border bg-card shadow-sm hover:border-lime-400/60" style={{ animationDelay: "120ms", animationFillMode: "backwards" }}>
          <CardContent className="flex h-full flex-col p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <p className="pt-1 text-xs font-semibold text-muted-foreground sm:text-sm">
                Live BMI Preview
              </p>
              <span className="hidden size-10 shrink-0 items-center justify-center rounded-2xl min-[420px]:flex bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 sm:size-11"><Activity className="size-5" aria-hidden="true" /></span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="text-2xl font-extrabold tracking-tight break-words text-foreground tabular-nums sm:text-3xl">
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

        <Card className="kcalio-card-enter kcalio-hover-lift h-full min-w-0 rounded-3xl border border-border bg-card shadow-sm hover:border-lime-400/60" style={{ animationDelay: "180ms", animationFillMode: "backwards" }}>
          <CardContent className="flex h-full flex-col p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <p className="pt-1 text-xs font-semibold text-muted-foreground sm:text-sm">
                {t("body.goalWeight")}
              </p>
              <span className="hidden size-10 shrink-0 items-center justify-center rounded-2xl min-[420px]:flex bg-amber-500/15 text-amber-600 dark:text-amber-300 sm:size-11"><CalendarDays className="size-5" aria-hidden="true" /></span>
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
                      <span className="text-2xl font-extrabold tracking-tight break-words text-foreground tabular-nums sm:text-3xl">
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
                <p className="mt-2 text-2xl font-extrabold tracking-tight break-words text-foreground tabular-nums sm:text-3xl">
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

      {/* Bento: trend + log form on xl; architecture + history full width */}
      <div className="grid grid-cols-1 items-start gap-4 sm:gap-6 xl:grid-cols-12">
        <Card className="kcalio-card-enter min-w-0 rounded-3xl border border-border bg-card shadow-sm xl:order-2 xl:col-span-4" style={{ animationDelay: "120ms" }}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-bold text-foreground">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-lime-400/25 text-emerald-700 dark:bg-lime-400/15 dark:text-lime-300"><Scale className="size-4.5" aria-hidden="true" /></span>
              Log Daily Weight &amp; Height
            </CardTitle>
            <CardDescription>
              Log or update measurements for any day. Latest entries sync
              automatically with your profile.
            </CardDescription>
          </CardHeader>

          <form onSubmit={handleSaveMetric}>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="metric-date">Measurement Date</Label>
                <Input
                  id="metric-date"
                  type="date"
                  max={todayKey}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                  className="h-11 rounded-xl bg-background font-mono"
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
                    className="h-11 rounded-xl bg-background font-mono"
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
                    className="h-11 rounded-xl bg-background font-mono"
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
                  className="h-11 rounded-xl bg-background"
                />
              </div>

              <Button
                type="submit"
                disabled={isSaving}
                className="kcalio-lime-glow min-h-12 w-full gap-2 rounded-2xl bg-lime-400 text-base font-bold text-emerald-950 hover:bg-lime-300 focus-visible:ring-lime-400"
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
          className="min-w-0 xl:order-3 xl:col-span-12"
          weightKg={validWeight}
          heightCm={validHeight}
          age={computedAge}
          gender={user?.gender ?? null}
          dailyCalorieGoal={user?.dailyCalorieGoal ?? 2000}
          caloriesBurnedToday={todayStats?.caloriesBurnedToday ?? 0}
        />

      {/* Trend Chart */}
      <Card className="kcalio-card-enter h-full min-w-0 rounded-3xl border border-border bg-card shadow-sm xl:order-1 xl:col-span-8" style={{ animationDelay: "60ms" }}>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-bold text-foreground sm:text-xl">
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
            <BodyMetricsChartSkeleton />
          ) : entries.length === 0 ? (
            <div className="flex h-55 flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-accent/40 p-4 text-center">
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
            <BodyMetricsChartSkeleton />
          ) : (
            <div
              className={cn(
                "transition-opacity duration-150",
                isHistoryFetching && "opacity-60"
              )}
            >
              <BodyMetricsChart data={chartData} />
            </div>
          )}
        </CardContent>
      </Card>

      {/* History Log Table (Desktop) & Cards (Mobile) */}
      <Card className="kcalio-card-enter min-w-0 rounded-3xl border border-border bg-card shadow-sm xl:order-4 xl:col-span-12" style={{ animationDelay: "180ms" }}>
        <CardHeader>
          <CardTitle className="text-lg font-bold text-foreground sm:text-xl">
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
              <div className="hidden overflow-x-auto rounded-2xl border border-border md:block">
                <Table className="min-w-[680px]">
                  <TableHeader>
                    <TableRow className="bg-accent/60 hover:bg-accent/60">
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
                      <TableRow key={entry.id} className="hover:bg-accent/40">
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
                        <TableCell className="max-w-50 truncate text-xs text-muted-foreground">
                          {entry.notes || "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => loadEntryIntoEditor(entry)}
                              className="min-h-10 rounded-xl px-3 font-semibold text-emerald-700 hover:bg-lime-400/20 dark:text-lime-300"
                            >
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Delete body measurement on ${entry.date}`}
                              onClick={() => setPendingDelete(entry)}
                              className="size-10 rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive"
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
                    className="kcalio-card-enter min-w-0 rounded-2xl border border-border bg-accent/40 p-4"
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
                          className="min-h-10 rounded-xl px-3 text-xs font-semibold"
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete body measurement on ${entry.date}`}
                          onClick={() => setPendingDelete(entry)}
                          className="size-10 rounded-xl text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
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
                      <p className="mt-2 text-xs break-words text-muted-foreground">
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
      </div>

      {/* Confirm Delete */}
      <Dialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
      >
        <DialogContent className="max-w-[calc(100vw-2rem)] rounded-3xl border-border bg-card sm:max-w-sm">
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
