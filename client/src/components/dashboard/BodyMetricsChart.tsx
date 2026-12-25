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
    <div className="rounded-2xl border border-lime-400/50 bg-popover px-3.5 py-2.5 text-xs shadow-lg">
      <p className="font-semibold text-foreground">{pt.date}</p>
      <p className="mt-1 font-mono text-sm font-bold text-emerald-600 dark:text-lime-300">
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
    <div className="h-64 w-full min-w-0 sm:h-72" role="img" aria-label="Weight trend chart">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <AreaChart
          data={data}
          margin={{ top: 12, right: 12, left: -8, bottom: 4 }}
        >
          <defs>
            <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#a3e635" stopOpacity={0.45} />
              <stop offset="95%" stopColor="#a3e635" stopOpacity={0.02} />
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
            tickLine={false}
            axisLine={false}
            minTickGap={24}
            stroke="currentColor"
            className="text-muted-foreground"
          />
          <YAxis
            domain={["auto", "auto"]}
            tick={{ fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            stroke="currentColor"
            className="text-muted-foreground"
            unit=" kg"
            width={58}
          />
          <Tooltip content={<WeightTooltip />} cursor={{ stroke: "#a3e635", strokeDasharray: "4 4" }} />
          <Area
            type="monotone"
            dataKey="weight"
            name="Weight (kg)"
            stroke="#65a30d"
            strokeWidth={3}
            fill="url(#weightAreaGrad)"
            dot={false}
            activeDot={{ r: 6, stroke: "#ecfccb", strokeWidth: 2, fill: "#a3e635" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
