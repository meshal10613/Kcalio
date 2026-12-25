"use client";

import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { WorkoutAnimationKey } from "@/types/enum";

interface WorkoutAnimationFigureProps {
  animationKey: WorkoutAnimationKey;
  completed?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function WorkoutAnimationFigure({
  animationKey,
  completed = false,
  size = "md",
  className,
}: WorkoutAnimationFigureProps) {
  const strokeColor = completed ? "#65a30d" : "#059669";
  const accentColor = completed ? "#a3e635" : "#84cc16";

  const sizeClass =
    size === "sm"
      ? "size-14"
      : size === "lg"
        ? "h-28 w-28"
        : "size-20";

  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-3xl border shadow-sm transition-colors",
        completed
          ? "border-lime-400/70 bg-lime-400/20 dark:bg-lime-400/10"
          : "border-border bg-gradient-to-br from-accent/80 to-lime-400/10 dark:from-card dark:to-lime-400/5",
        sizeClass,
        className
      )}
    >
      <svg
        viewBox="0 0 80 80"
        className="size-full p-1.5"
        aria-hidden="true"
      >
        {/* Floor baseline */}
        <line
          x1="10"
          y1="70"
          x2="70"
          y2="70"
          stroke="currentColor"
          className="text-border"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {animationKey === WorkoutAnimationKey.PUSHUP && (
          <g className={completed ? "" : "kcalio-anim-pushup"}>
            {/* Floor push-up figure */}
            <circle cx="58" cy="40" r="5" fill={strokeColor} />
            <line x1="20" y1="54" x2="54" y2="44" stroke={strokeColor} strokeWidth="5" strokeLinecap="round" />
            <line x1="52" y1="45" x2="52" y2="66" stroke={accentColor} strokeWidth="3.5" strokeLinecap="round" />
            <line x1="20" y1="54" x2="15" y2="68" stroke={strokeColor} strokeWidth="4" strokeLinecap="round" />
          </g>
        )}

        {animationKey === WorkoutAnimationKey.PRESS && (
          <g>
            {/* Torso on bench/standing */}
            <circle cx="40" cy="28" r="5" fill={strokeColor} />
            <line x1="40" y1="34" x2="40" y2="54" stroke={strokeColor} strokeWidth="5.5" strokeLinecap="round" />
            <line x1="34" y1="54" x2="32" y2="68" stroke={strokeColor} strokeWidth="4" strokeLinecap="round" />
            <line x1="46" y1="54" x2="48" y2="68" stroke={strokeColor} strokeWidth="4" strokeLinecap="round" />
            {/* Moving barbell + arms */}
            <g className={completed ? "" : "kcalio-anim-press"}>
              <line x1="24" y1="22" x2="56" y2="22" stroke={accentColor} strokeWidth="3" strokeLinecap="round" />
              <circle cx="23" cy="22" r="3" fill={accentColor} />
              <circle cx="57" cy="22" r="3" fill={accentColor} />
              <line x1="34" y1="37" x2="29" y2="22" stroke={strokeColor} strokeWidth="3.5" strokeLinecap="round" />
              <line x1="46" y1="37" x2="51" y2="22" stroke={strokeColor} strokeWidth="3.5" strokeLinecap="round" />
            </g>
          </g>
        )}

        {animationKey === WorkoutAnimationKey.SQUAT && (
          <g className={completed ? "" : "kcalio-anim-squat"}>
            <circle cx="40" cy="20" r="5" fill={strokeColor} />
            <line x1="40" y1="26" x2="38" y2="45" stroke={strokeColor} strokeWidth="5.5" strokeLinecap="round" />
            <line x1="38" y1="32" x2="52" y2="36" stroke={accentColor} strokeWidth="3.5" strokeLinecap="round" />
            <polyline
              points="38,45 48,55 43,69"
              fill="none"
              stroke={strokeColor}
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <polyline
              points="35,45 27,56 32,69"
              fill="none"
              stroke={strokeColor}
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        {animationKey === WorkoutAnimationKey.LUNGE && (
          <g className={completed ? "" : "kcalio-anim-lunge"}>
            <circle cx="40" cy="19" r="5" fill={strokeColor} />
            <line x1="40" y1="25" x2="40" y2="46" stroke={strokeColor} strokeWidth="5.5" strokeLinecap="round" />
            <polyline
              points="40,46 53,53 53,68"
              fill="none"
              stroke={accentColor}
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <polyline
              points="40,46 27,58 21,68"
              fill="none"
              stroke={strokeColor}
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        {animationKey === WorkoutAnimationKey.PULL && (
          <g>
            {/* Pull-up bar */}
            <line x1="16" y1="14" x2="64" y2="14" stroke={accentColor} strokeWidth="3" strokeLinecap="round" />
            <g className={completed ? "" : "kcalio-anim-pull"}>
              <circle cx="40" cy="28" r="5" fill={strokeColor} />
              <line x1="40" y1="34" x2="40" y2="54" stroke={strokeColor} strokeWidth="5.5" strokeLinecap="round" />
              <line x1="34" y1="37" x2="29" y2="14" stroke={strokeColor} strokeWidth="3.2" strokeLinecap="round" />
              <line x1="46" y1="37" x2="51" y2="14" stroke={strokeColor} strokeWidth="3.2" strokeLinecap="round" />
              <line x1="37" y1="54" x2="36" y2="67" stroke={strokeColor} strokeWidth="4" strokeLinecap="round" />
              <line x1="43" y1="54" x2="44" y2="67" stroke={strokeColor} strokeWidth="4" strokeLinecap="round" />
            </g>
          </g>
        )}

        {animationKey === WorkoutAnimationKey.CURL && (
          <g>
            <circle cx="38" cy="20" r="5" fill={strokeColor} />
            <line x1="38" y1="26" x2="38" y2="48" stroke={strokeColor} strokeWidth="5.5" strokeLinecap="round" />
            <line x1="35" y1="48" x2="34" y2="68" stroke={strokeColor} strokeWidth="4" strokeLinecap="round" />
            <line x1="41" y1="48" x2="44" y2="68" stroke={strokeColor} strokeWidth="4" strokeLinecap="round" />
            {/* Curling arm & dumbbell */}
            <g className={completed ? "" : "kcalio-anim-curl"}>
              <line x1="41" y1="32" x2="48" y2="44" stroke={strokeColor} strokeWidth="3.5" strokeLinecap="round" />
              <line x1="48" y1="44" x2="57" y2="42" stroke={accentColor} strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="58" cy="42" r="3" fill={accentColor} />
            </g>
          </g>
        )}

        {animationKey === WorkoutAnimationKey.PLANK && (
          <g className={completed ? "" : "kcalio-anim-plank"}>
            <circle cx="60" cy="47" r="4.5" fill={strokeColor} />
            <line x1="18" y1="53" x2="56" y2="51" stroke={strokeColor} strokeWidth="5.5" strokeLinecap="round" />
            <polyline
              points="54,51 54,66 61,66"
              fill="none"
              stroke={accentColor}
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <line x1="18" y1="53" x2="15" y2="67" stroke={strokeColor} strokeWidth="3.8" strokeLinecap="round" />
          </g>
        )}

        {animationKey === WorkoutAnimationKey.CARDIO && (
          <g className={completed ? "" : "kcalio-anim-cardio-hop"}>
            <circle cx="40" cy="20" r="5" fill={strokeColor} />
            <line x1="40" y1="26" x2="40" y2="46" stroke={strokeColor} strokeWidth="5.5" strokeLinecap="round" />
            <line
              x1="36"
              y1="30"
              x2="23"
              y2="34"
              stroke={accentColor}
              strokeWidth="3.5"
              strokeLinecap="round"
              className={completed ? "" : "kcalio-anim-cardio-arm-l"}
            />
            <line
              x1="44"
              y1="30"
              x2="57"
              y2="34"
              stroke={accentColor}
              strokeWidth="3.5"
              strokeLinecap="round"
              className={completed ? "" : "kcalio-anim-cardio-arm-r"}
            />
            <line x1="38" y1="46" x2="29" y2="65" stroke={strokeColor} strokeWidth="4" strokeLinecap="round" />
            <line x1="42" y1="46" x2="51" y2="65" stroke={strokeColor} strokeWidth="4" strokeLinecap="round" />
          </g>
        )}

        {animationKey === WorkoutAnimationKey.FULL_BODY && (
          <g className={completed ? "" : "kcalio-anim-full-body"}>
            <circle cx="40" cy="19" r="5" fill={strokeColor} />
            <line x1="40" y1="25" x2="40" y2="46" stroke={strokeColor} strokeWidth="5.5" strokeLinecap="round" />
            <line x1="38" y1="29" x2="24" y2="20" stroke={accentColor} strokeWidth="3.5" strokeLinecap="round" />
            <line x1="42" y1="29" x2="56" y2="20" stroke={accentColor} strokeWidth="3.5" strokeLinecap="round" />
            <line x1="38" y1="46" x2="31" y2="67" stroke={strokeColor} strokeWidth="4" strokeLinecap="round" />
            <line x1="42" y1="46" x2="49" y2="67" stroke={strokeColor} strokeWidth="4" strokeLinecap="round" />
          </g>
        )}
      </svg>

      {completed && (
        <span className="kcalio-lime-glow absolute top-1.5 right-1.5 rounded-full bg-lime-400 p-0.5 text-emerald-950 shadow-sm">
          <CheckCircle2 className="size-3.5" aria-hidden="true" />
        </span>
      )}
    </div>
  );
}
