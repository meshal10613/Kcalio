"use client";

import { useSyncExternalStore } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, PieChart as PieIcon, TrendingUp } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatKcal } from "@/lib/utils";
import type { DashboardStatsResponse } from "@/types/dashboard";

const emptySubscribe = () => () => {};

interface DashboardChartsProps {
  stats?: DashboardStatsResponse;
  isLoading: boolean;
}

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string | number;
  payload?: Record<string, unknown>;
}

function CustomChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  const nonZero = payload.filter((p) => Number(p.value ?? 0) > 0);
  if (nonZero.length === 0) return null;

  return (
    <div className="rounded-xl border border-border bg-popover/95 px-3 py-2 text-xs text-popover-foreground shadow-lg backdrop-blur-xs">
      {label && <p className="mb-1.5 font-semibold text-foreground">{label}</p>}
      <div className="space-y-1">
        {nonZero.map((entry, idx) => (
          <div
            key={`${entry.name ?? idx}`}
            className="flex items-center justify-between gap-4"
          >
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: entry.color || "#10b981" }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold text-foreground">
              {formatKcal(Number(entry.value ?? 0))} kcal
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardCharts({ stats, isLoading }: DashboardChartsProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (isLoading || !mounted) {
    return (
      <section
        aria-label="Nutrition analytics charts"
        className="grid grid-cols-1 gap-4 lg:grid-cols-12"
      >
        <Card className="border-border/70 lg:col-span-7">
          <CardContent className="p-5">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="mt-4 h-[260px] w-full rounded-xl" />
          </CardContent>
        </Card>
        <Card className="border-border/70 lg:col-span-5">
          <CardContent className="p-5">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="mt-4 h-[260px] w-full rounded-xl" />
          </CardContent>
        </Card>
        <Card className="border-border/70 lg:col-span-12">
          <CardContent className="p-5">
            <Skeleton className="h-5 w-52" />
            <Skeleton className="mt-4 h-[250px] w-full rounded-xl" />
          </CardContent>
        </Card>
      </section>
    );
  }

  const stackedRows = stats?.stackedPeriods.rows ?? [];
  const foodKeys = stats?.stackedPeriods.foodKeys ?? [];
  const categories = stats?.categoryBreakdown ?? [];
  const weeklyTrend = stats?.weeklyTrend ?? [];
  const dailyGoal = stats?.dailyCalorieGoal ?? 2000;
  const totalKcal = stats?.totalKcal ?? 0;

  return (
    <section
      aria-label="Nutrition analytics charts"
      className="grid grid-cols-1 gap-4 lg:grid-cols-12"
    >
      {/* 1. Stacked Horizontal Bar Chart: Meal Periods segmented by Food Item */}
      <Card className="border-border/70 bg-card shadow-xs lg:col-span-7">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-sky-500/12 text-sky-600 dark:text-sky-400">
              <BarChart3 className="size-4" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold">
                Meal Period Breakdown by Food
              </CardTitle>
              <CardDescription>
                Stacked calories across Morning, Midday, Afternoon, Evening &amp; Snacks
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {foodKeys.length === 0 ? (
            <div className="flex h-[260px] items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
              Log meals for this date to visualize your meal-period stack.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="h-[245px] w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart
                    data={stackedRows}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={false}
                      stroke="currentColor"
                      className="text-border/70"
                    />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 11 }}
                      stroke="currentColor"
                      className="text-muted-foreground"
                      unit=" kcal"
                    />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={78}
                      tick={{ fontSize: 12 }}
                      stroke="currentColor"
                      className="text-muted-foreground"
                    />
                    <Tooltip
                      content={<CustomChartTooltip />}
                      cursor={{ fill: "rgba(148, 163, 184, 0.12)" }}
                    />
                    {foodKeys.map((fk, idx) => (
                      <Bar
                        key={fk.key}
                        dataKey={fk.key}
                        name={fk.label}
                        stackId="meals"
                        fill={fk.color}
                        radius={
                          idx === foodKeys.length - 1 ? [0, 4, 4, 0] : [0, 0, 0, 0]
                        }
                        barSize={22}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {foodKeys.map((fk) => (
                  <span
                    key={fk.key}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-muted/40 px-2.5 py-0.5 text-[11px] text-foreground"
                  >
                    <span
                      className="size-2 rounded-full"
                      style={{ backgroundColor: fk.color }}
                      aria-hidden="true"
                    />
                    {fk.label}
                  </span>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 2. Doughnut Breakdown Chart: Calorie % Share by Food Category */}
      <Card className="border-border/70 bg-card shadow-xs lg:col-span-5">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-violet-500/12 text-violet-600 dark:text-violet-400">
              <PieIcon className="size-4" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold">
                Category Calorie Share
              </CardTitle>
              <CardDescription>
                Percentage contribution by food group
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {categories.length === 0 ? (
            <div className="flex h-[260px] items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
              No category breakdown available for this day yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-2">
              <div className="relative h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <PieChart>
                    <Pie
                      data={categories}
                      dataKey="kcal"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={84}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {categories.map((entry) => (
                        <Cell key={entry.category} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-lg font-bold text-foreground tabular-nums">
                    {formatKcal(totalKcal)}
                  </span>
                  <span className="text-[11px] text-muted-foreground">kcal</span>
                </div>
              </div>

              <ul className="space-y-2">
                {categories.map((item) => (
                  <li
                    key={item.category}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate text-foreground">
                        {item.category}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-muted-foreground">
                      {item.percentage}% ({formatKcal(item.kcal)})
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3. 7-Day Calorie Trend Area Chart */}
      <Card className="border-border/70 bg-card shadow-xs lg:col-span-12">
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="size-4" aria-hidden="true" />
              </div>
              <div>
                <CardTitle className="text-base font-semibold">
                  7-Day Calorie Intake &amp; Burn Trend
                </CardTitle>
                <CardDescription>
                  Daily intake and workout burn compared against your{" "}
                  {formatKcal(dailyGoal)} kcal target line
                </CardDescription>
              </div>
            </div>
            <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
              <span className="h-0.5 w-4 border-t-2 border-dashed border-amber-500" />
              Daily Goal ({formatKcal(dailyGoal)} kcal)
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart
                data={weeklyTrend}
                margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
              >
              <defs>
                  <linearGradient id="kcalTrendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="burnedTrendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="currentColor"
                  className="text-border/70"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11 }}
                  stroke="currentColor"
                  className="text-muted-foreground"
                />
                <YAxis
                  tick={{ fontSize: 11 }}
                  stroke="currentColor"
                  className="text-muted-foreground"
                  unit=" kcal"
                  width={70}
                />
                <Tooltip content={<CustomChartTooltip />} />
                <ReferenceLine
                  y={dailyGoal}
                  stroke="#f59e0b"
                  strokeDasharray="5 4"
                  strokeWidth={1.5}
                />
                <Area
                  type="monotone"
                  dataKey="totalKcal"
                  name="Intake Calories"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#kcalTrendGrad)"
                  activeDot={{ r: 5 }}
                />
                <Area
                  type="monotone"
                  dataKey="burnedKcal"
                  name="Workout Burned"
                  stroke="#0ea5e9"
                  strokeWidth={2}
                  fill="url(#burnedTrendGrad)"
                  activeDot={{ r: 4 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
