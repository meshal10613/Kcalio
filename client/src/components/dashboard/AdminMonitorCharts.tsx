"use client";

import { motion } from "motion/react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "#10b981",
  PENDING: "#f59e0b",
  BLOCKED: "#ef4444",
  APPROVED: "#10b981",
  REJECTED: "#ef4444",
};

export interface AdminMonitorChartsData {
  dailyActivity: Array<{
    date: string;
    label: string;
    mealsLogged: number;
    workoutsCompleted: number;
  }>;
  usersByStatus: Array<{ status: string; count: number }>;
  requestsByStatus: Array<{ status: string; count: number }>;
  topFoodCategories: Array<{ category: string; count: number }>;
}

export function AdminMonitorCharts({ data }: { data: AdminMonitorChartsData }) {
  return (
    <>
      <div className="grid min-w-0 grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-3">
        <motion.div
          className="min-w-0 lg:col-span-2"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.15 }}
        >
          <Card className="kcalio-hover-lift h-full min-w-0 rounded-3xl border border-border/70 bg-card text-card-foreground shadow-[0_18px_45px_-24px_rgb(6_78_59/0.28)] dark:shadow-[0_18px_45px_-20px_rgb(163_230_53/0.16)]">
            <CardHeader>
              <CardTitle className="text-base font-bold tracking-tight text-foreground">7-Day Platform Activity</CardTitle>
              <CardDescription>
                Daily meals logged and workouts completed across all users
              </CardDescription>
            </CardHeader>
            <CardContent className="h-64 min-w-0 px-2 sm:h-72 sm:px-6">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.dailyActivity}>
                  <defs>
                    <linearGradient id="mealsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="workoutsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip contentStyle={{ borderRadius: 16, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)" }} />
                  <Area
                    type="monotone"
                    dataKey="mealsLogged"
                    name="Meals Logged"
                    stroke="#10b981"
                    fill="url(#mealsGrad)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="workoutsCompleted"
                    name="Workouts Completed"
                    stroke="#0ea5e9"
                    fill="url(#workoutsGrad)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          className="min-w-0"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.2 }}
        >
          <Card className="kcalio-hover-lift h-full min-w-0 rounded-3xl border border-border/70 bg-card text-card-foreground shadow-[0_18px_45px_-24px_rgb(6_78_59/0.28)] dark:shadow-[0_18px_45px_-20px_rgb(163_230_53/0.16)]">
            <CardHeader>
              <CardTitle className="text-base font-bold tracking-tight text-foreground">User Account Statuses</CardTitle>
              <CardDescription>Active, Pending, and Blocked distribution</CardDescription>
            </CardHeader>
            <CardContent className="h-64 min-w-0 px-2 sm:h-72 sm:px-6">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.usersByStatus}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={4}
                  >
                    {data.usersByStatus.map((entry) => (
                      <Cell
                        key={entry.status}
                        fill={STATUS_COLORS[entry.status] ?? "#64748b"}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 16, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)" }} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
        <motion.div
          className="min-w-0"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.25 }}
        >
          <Card className="kcalio-hover-lift h-full min-w-0 rounded-3xl border border-border/70 bg-card text-card-foreground shadow-[0_18px_45px_-24px_rgb(6_78_59/0.28)] dark:shadow-[0_18px_45px_-20px_rgb(163_230_53/0.16)]">
            <CardHeader>
              <CardTitle className="text-base font-bold tracking-tight text-foreground">Food Request Queue</CardTitle>
              <CardDescription>Pending vs Approved vs Rejected submissions</CardDescription>
            </CardHeader>
            <CardContent className="h-60 min-w-0 px-2 sm:h-64 sm:px-6">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.requestsByStatus}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label
                  >
                    {data.requestsByStatus.map((entry) => (
                      <Cell
                        key={entry.status}
                        fill={STATUS_COLORS[entry.status] ?? "#64748b"}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 16, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)" }} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          className="min-w-0"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.3 }}
        >
          <Card className="kcalio-hover-lift h-full min-w-0 rounded-3xl border border-border/70 bg-card text-card-foreground shadow-[0_18px_45px_-24px_rgb(6_78_59/0.28)] dark:shadow-[0_18px_45px_-20px_rgb(163_230_53/0.16)]">
            <CardHeader>
              <CardTitle className="text-base font-bold tracking-tight text-foreground">Top Logged Food Categories</CardTitle>
              <CardDescription>Most frequently logged meal categories</CardDescription>
            </CardHeader>
            <CardContent className="h-60 min-w-0 px-2 sm:h-64 sm:px-6">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.topFoodCategories}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="category" tick={{ fontSize: 11 }} interval={0} angle={-18} textAnchor="end" height={48} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: 16, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)" }} />
                  <Bar dataKey="count" name="Meals" fill="#84cc16" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </>
  );
}
