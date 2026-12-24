"use client";

import { useState } from "react";
import { Activity, Flame, HeartPulse, Ruler, Scale, Sparkles } from "lucide-react";
import { AnimatedCounter } from "@/components/dashboard/AnimatedCounter";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  calculateBmi,
  calculateBmr,
  cn,
  formatKcal,
  getBmiInsight,
} from "@/lib/utils";
import { Gender } from "@/types/enum";

type FocusZone = "overview" | "metabolism" | "proportion" | "energy";

interface HumanArchitectureCardProps {
  weightKg: number | null | undefined;
  heightCm: number | null | undefined;
  age: number | null | undefined;
  gender: Gender | null | undefined;
  dailyCalorieGoal?: number;
  caloriesBurnedToday?: number;
  className?: string;
}

export function HumanArchitectureCard({
  weightKg,
  heightCm,
  age,
  gender,
  dailyCalorieGoal = 2000,
  caloriesBurnedToday = 0,
  className,
}: HumanArchitectureCardProps) {
  const [focusZone, setFocusZone] = useState<FocusZone>("overview");

  const resolvedWeight = weightKg && weightKg > 0 ? weightKg : 68;
  const resolvedHeight = heightCm && heightCm > 0 ? heightCm : 170;
  const resolvedAge = age ?? 26;
  const resolvedGender: Gender = gender ?? Gender.MAN;
  const hasRealMeasurements = Boolean(
    weightKg && weightKg > 0 && heightCm && heightCm > 0
  );

  const bmi = calculateBmi(resolvedWeight, resolvedHeight) ?? 23.5;
  const bmiInsight = getBmiInsight(hasRealMeasurements ? bmi : null);
  const bmr =
    calculateBmr({
      weightKg: resolvedWeight,
      heightCm: resolvedHeight,
      age: resolvedAge,
      gender: resolvedGender,
    }) ?? 1600;
  const maintenanceTdee = Math.round(bmr * 1.375) + caloriesBurnedToday;

  // Map anthropometry smoothly into balanced anatomical blueprint geometry
  const heightNorm = Math.max(145, Math.min(200, resolvedHeight));
  const verticalStretch = 0.88 + ((heightNorm - 145) / 55) * 0.22; // 0.88..1.10

  const bmiNorm = Math.max(16, Math.min(35, bmi));
  const frameFactor = 0.82 + ((bmiNorm - 16) / 19) * 0.44; // 0.82..1.26

  const shoulderHalf =
    (resolvedGender === Gender.MAN ? 31 : 26) * (0.94 + (frameFactor - 1) * 0.35);
  const waistHalf =
    (resolvedGender === Gender.MAN ? 18 : 16.5) * frameFactor;
  const hipHalf =
    (resolvedGender === Gender.MAN ? 21 : 24) * (0.9 + (frameFactor - 1) * 0.48);

  const accentStroke =
    bmi < 18.5
      ? "#0ea5e9"
      : bmi < 25
        ? "#10b981"
        : bmi < 30
          ? "#f59e0b"
          : "#f43f5e";

  const focusTabs: Array<{ id: FocusZone; label: string }> = [
    { id: "overview", label: "Frame" },
    { id: "metabolism", label: "Core BMR" },
    { id: "proportion", label: "Proportions" },
    { id: "energy", label: "Daily Burn" },
  ];

  const centerX = 130;
  const torsoTop = 64;
  const waistY = 126;
  const hipY = 152;
  const ankleY = Math.round(152 + 86 * verticalStretch);
  const shoulderY = torsoTop + 8;

  const torsoPath = [
    `M ${centerX - shoulderHalf} ${shoulderY}`,
    `Q ${centerX} ${torsoTop - 4} ${centerX + shoulderHalf} ${shoulderY}`,
    `C ${centerX + shoulderHalf - 2} ${shoulderY + 26}, ${centerX + waistHalf + 2} ${waistY - 12}, ${centerX + waistHalf} ${waistY}`,
    `C ${centerX + hipHalf} ${waistY + 12}, ${centerX + hipHalf} ${hipY - 4}, ${centerX + hipHalf - 2} ${hipY}`,
    `L ${centerX - hipHalf + 2} ${hipY}`,
    `C ${centerX - hipHalf} ${hipY - 4}, ${centerX - hipHalf} ${waistY + 12}, ${centerX - waistHalf} ${waistY}`,
    `C ${centerX - waistHalf - 2} ${waistY - 12}, ${centerX - shoulderHalf + 2} ${shoulderY + 26}, ${centerX - shoulderHalf} ${shoulderY}`,
    "Z",
  ].join(" ");

  return (
    <Card
      className={cn(
        "kcalio-card-enter overflow-hidden border-border/70 bg-card shadow-xs",
        className
      )}
    >
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Sparkles className="size-4 text-primary" aria-hidden="true" />
              Human Architecture &amp; Metabolic Model
            </CardTitle>
            <CardDescription>
              Live biomechanical proportion &amp; energy model driven by your weight,
              height, age, BMI, and BMR
            </CardDescription>
          </div>
          <Badge
            variant="outline"
            className={cn("text-xs font-medium", bmiInsight.badgeClass)}
          >
            {hasRealMeasurements ? `${bmiInsight.category} (BMI ${bmi})` : "Preview Mode"}
          </Badge>
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5" role="tablist" aria-label="Architecture focus zones">
          {focusTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={focusZone === tab.id}
              onClick={() => setFocusZone(tab.id)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                focusZone === tab.id
                  ? "border-primary/40 bg-primary/15 text-primary"
                  : "border-border/70 bg-muted/40 text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="grid grid-cols-1 items-center gap-5 md:grid-cols-12">
        {/* Interactive Biomechanical SVG Silhouette */}
        <div className="relative flex flex-col items-center justify-center rounded-2xl border border-border/60 bg-gradient-to-b from-muted/40 via-background to-muted/30 p-3 md:col-span-5">
          <svg
            viewBox="0 0 260 280"
            className="h-64 w-full max-w-[240px] select-none sm:h-72"
            role="img"
            aria-label={`Human architecture blueprint for ${resolvedHeight} cm, ${resolvedWeight} kg, BMI ${bmi}, BMR ${bmr} kcal`}
          >
            <defs>
              <radialGradient id="kcalioCoreGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={accentStroke} stopOpacity="0.65" />
                <stop offset="100%" stopColor={accentStroke} stopOpacity="0" />
              </radialGradient>
              <linearGradient id="kcalioBodyFill" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={accentStroke} stopOpacity="0.24" />
                <stop offset="100%" stopColor={accentStroke} stopOpacity="0.08" />
              </linearGradient>
            </defs>

            {/* Blueprint grid background lines */}
            <g className="text-border" stroke="currentColor" strokeWidth="0.6" strokeDasharray="3 4" opacity="0.5">
              <line x1="26" y1="36" x2="234" y2="36" />
              <line x1="26" y1="100" x2="234" y2="100" />
              <line x1="26" y1="165" x2="234" y2="165" />
              <line x1="26" y1="238" x2="234" y2="238" />
              <line x1={centerX} y1="20" x2={centerX} y2="262" />
            </g>

            {/* Stature Ruler on left */}
            <g className="text-muted-foreground" stroke="currentColor" strokeWidth="1.2">
              <line x1="30" y1="34" x2="30" y2={ankleY} />
              <line x1="25" y1="34" x2="35" y2="34" />
              <line x1="26" y1={waistY} x2="34" y2={waistY} />
              <line x1="25" y1={ankleY} x2="35" y2={ankleY} />
            </g>
            <text
              x="16"
              y="144"
              transform="rotate(-90 16 144)"
              textAnchor="middle"
              className="fill-muted-foreground font-mono text-[10px]"
            >
              {resolvedHeight} cm
            </text>

            {/* Animated blueprint scanner line */}
            <line
              x1="44"
              y1="42"
              x2="216"
              y2="42"
              stroke={accentStroke}
              strokeWidth="1.2"
              strokeDasharray="4 3"
              className="kcalio-scan-beam"
            />

            {/* Proportion calipers when Proportion focus is active */}
            {focusZone === "proportion" && (
              <g stroke={accentStroke} strokeWidth="1.1" strokeDasharray="3 2" opacity="0.9">
                <line
                  x1={centerX - shoulderHalf - 8}
                  y1={shoulderY}
                  x2={centerX + shoulderHalf + 8}
                  y2={shoulderY}
                />
                <line
                  x1={centerX - waistHalf - 8}
                  y1={waistY}
                  x2={centerX + waistHalf + 8}
                  y2={waistY}
                />
                <line
                  x1={centerX - hipHalf - 8}
                  y1={hipY}
                  x2={centerX + hipHalf + 8}
                  y2={hipY}
                />
              </g>
            )}

            {/* Dynamic Figure Group */}
            <g className="kcalio-breathe">
              {/* Head */}
              <circle
                cx={centerX}
                cy="42"
                r="14.5"
                fill="url(#kcalioBodyFill)"
                stroke={accentStroke}
                strokeWidth="2"
              />
              {/* Neck */}
              <line
                x1={centerX}
                y1="57"
                x2={centerX}
                y2={torsoTop}
                stroke={accentStroke}
                strokeWidth="5"
                strokeLinecap="round"
              />

              {/* Torso proportional polygon */}
              <path
                d={torsoPath}
                fill="url(#kcalioBodyFill)"
                stroke={accentStroke}
                strokeWidth="2"
                strokeLinejoin="round"
              />

              {/* Left & Right Arms */}
              <path
                d={`M ${centerX - shoulderHalf} ${shoulderY + 2} Q ${centerX - shoulderHalf - 11} ${waistY - 6} ${centerX - shoulderHalf - 8} ${hipY + 14}`}
                fill="none"
                stroke={accentStroke}
                strokeWidth={Math.max(5.5, 6.2 * frameFactor)}
                strokeLinecap="round"
              />
              <path
                d={`M ${centerX + shoulderHalf} ${shoulderY + 2} Q ${centerX + shoulderHalf + 11} ${waistY - 6} ${centerX + shoulderHalf + 8} ${hipY + 14}`}
                fill="none"
                stroke={accentStroke}
                strokeWidth={Math.max(5.5, 6.2 * frameFactor)}
                strokeLinecap="round"
              />

              {/* Left & Right Legs */}
              <path
                d={`M ${centerX - hipHalf * 0.48} ${hipY} L ${centerX - hipHalf * 0.56} ${ankleY}`}
                fill="none"
                stroke={accentStroke}
                strokeWidth={Math.max(7, 8 * frameFactor)}
                strokeLinecap="round"
              />
              <path
                d={`M ${centerX + hipHalf * 0.48} ${hipY} L ${centerX + hipHalf * 0.56} ${ankleY}`}
                fill="none"
                stroke={accentStroke}
                strokeWidth={Math.max(7, 8 * frameFactor)}
                strokeLinecap="round"
              />
            </g>

            {/* Metabolic Energy Core (Heart / Solar Plexus Reactor) */}
            <circle
              cx={centerX}
              cy={shoulderY + 24}
              r={focusZone === "metabolism" ? 24 : 18}
              fill="url(#kcalioCoreGlow)"
              className="kcalio-core-pulse"
            />
            <circle
              cx={centerX}
              cy={shoulderY + 24}
              r="5.5"
              fill={accentStroke}
              className="kcalio-core-pulse"
            />

            {/* Stance Platform Ellipse */}
            <ellipse
              cx={centerX}
              cy={ankleY + 8}
              rx={Math.max(30, hipHalf + 14)}
              ry="6"
              fill={accentStroke}
              opacity="0.18"
            />

            {/* Callout Badges inside SVG */}
            <text
              x={centerX + shoulderHalf + 14}
              y={shoulderY + 22}
              className="fill-foreground font-mono text-[10px] font-semibold"
            >
              {resolvedWeight.toFixed(1)} kg
            </text>
            <text
              x={centerX + shoulderHalf + 14}
              y={shoulderY + 35}
              className="fill-muted-foreground font-mono text-[9px]"
            >
              {resolvedAge} yrs · {resolvedGender === Gender.MAN ? "M" : "F"}
            </text>
          </svg>

          {!hasRealMeasurements && (
            <p className="mt-1 text-center text-[11px] text-muted-foreground">
              Showing default proportions until you save your daily weight &amp; height.
            </p>
          )}
        </div>

        {/* Live Physiological Telemetry */}
        <div className="space-y-3 md:col-span-7">
          <div className="grid grid-cols-2 gap-2.5">
            <div
              className={cn(
                "rounded-xl border p-3 transition-colors",
                focusZone === "proportion"
                  ? "border-primary/40 bg-primary/8"
                  : "border-border/70 bg-muted/30"
              )}
            >
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Body Mass Index</span>
                <Scale className="size-3.5 text-emerald-500" aria-hidden="true" />
              </div>
              <p className="mt-1 text-xl font-bold tracking-tight tabular-nums">
                {bmi}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Healthy band: 18.5 - 24.9
              </p>
            </div>

            <div
              className={cn(
                "rounded-xl border p-3 transition-colors",
                focusZone === "metabolism"
                  ? "border-primary/40 bg-primary/8"
                  : "border-border/70 bg-muted/30"
              )}
            >
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Resting BMR</span>
                <Flame className="size-3.5 text-amber-500" aria-hidden="true" />
              </div>
              <p className="mt-1 text-xl font-bold tracking-tight tabular-nums">
                <AnimatedCounter value={bmr} suffix=" kcal" />
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Baseline organs &amp; brain burn
              </p>
            </div>

            <div className="rounded-xl border border-border/70 bg-muted/30 p-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Stature &amp; Frame</span>
                <Ruler className="size-3.5 text-sky-500" aria-hidden="true" />
              </div>
              <p className="mt-1 text-lg font-bold tracking-tight tabular-nums">
                {resolvedHeight} cm · {resolvedWeight} kg
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Age {resolvedAge} · {resolvedGender === Gender.MAN ? "Man" : "Woman"}
              </p>
            </div>

            <div
              className={cn(
                "rounded-xl border p-3 transition-colors",
                focusZone === "energy"
                  ? "border-primary/40 bg-primary/8"
                  : "border-border/70 bg-muted/30"
              )}
            >
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Active Daily Output</span>
                <HeartPulse className="size-3.5 text-rose-500" aria-hidden="true" />
              </div>
              <p className="mt-1 text-lg font-bold tracking-tight tabular-nums">
                {formatKcal(maintenanceTdee)} kcal
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Goal: {formatKcal(dailyCalorieGoal)} kcal · Burned{" "}
                {formatKcal(caloriesBurnedToday)}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
            <div className="flex items-start gap-2">
              <Activity
                className="mt-0.5 size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div className="space-y-1 text-xs">
                <p className="font-semibold text-foreground">
                  {focusZone === "overview" && "Biomechanical Frame Analysis"}
                  {focusZone === "metabolism" && "Metabolic Core Efficiency"}
                  {focusZone === "proportion" && "Skeletal & Waist-Hip Symmetry"}
                  {focusZone === "energy" && "Calorie Output vs Target"}
                </p>
                <p className="leading-relaxed text-muted-foreground">
                  {focusZone === "overview" && bmiInsight.message}
                  {focusZone === "metabolism" &&
                    `At ${resolvedWeight} kg and ${resolvedHeight} cm, your body burns ~${formatKcal(bmr)} kcal/day just maintaining vital tissue—before walking or training.`}
                  {focusZone === "proportion" &&
                    `Model scales automatically across BMI ${bmi} and ${resolvedHeight} cm height to visualize frame changes as your weight history evolves.`}
                  {focusZone === "energy" &&
                    `Estimated daily energy expenditure is ${formatKcal(maintenanceTdee)} kcal (including ${formatKcal(caloriesBurnedToday)} kcal logged from workouts today).`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
