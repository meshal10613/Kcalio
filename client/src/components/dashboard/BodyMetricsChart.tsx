"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface BodyMetricsChartPoint {
  date: string;
  shortLabel: string;
  weight: number;
  bmi: number;
  bmr: number | null;
}

function WeightTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: BodyMetricsChartPoint }>;
}) {
  if (!active || !payload?.length || !payload[0]?.payload) return null;
  const pt = payload[0].payload;
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="font-semibold text-foreground">{pt.date}</p>
      <p className="mt-1 font-mono text-emerald-600 dark:text-emerald-400">
        Weight: {pt.weight.toFixed(1)} kg
      </p>
      <p className="font-mono text-muted-foreground">BMI: {pt.bmi}</p>
      {pt.bmr != null && (
        <p className="font-mono text-muted-foreground">BMR: {pt.bmr} kcal</p>
      )}
    </div>
  );
}

export function BodyMetricsChart({
  data,
}: {
  data: BodyMetricsChartPoint[];
}) {
  return (
    <div className="h-62.5 w-full">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <AreaChart
          data={data}
          margin={{ top: 12, right: 16, left: 0, bottom: 4 }}
        >
          <defs>
            <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="currentColor"
            className="text-border/70"
          />
          <XAxis
            dataKey="shortLabel"
            tick={{ fontSize: 11 }}
            stroke="currentColor"
            className="text-muted-foreground"
          />
          <YAxis
            domain={["auto", "auto"]}
            tick={{ fontSize: 11 }}
            stroke="currentColor"
            className="text-muted-foreground"
            unit=" kg"
            width={62}
          />
          <Tooltip content={<WeightTooltip />} />
          <Area
            type="monotone"
            dataKey="weight"
            name="Weight (kg)"
            stroke="#10b981"
            strokeWidth={2.5}
            fill="url(#weightAreaGrad)"
            activeDot={{ r: 5 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
