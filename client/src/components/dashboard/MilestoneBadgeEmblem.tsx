"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

export interface MilestoneBadgeEmblemProps {
  badgeKey: string;
  tier: "bronze" | "silver" | "gold";
  earned?: boolean;
  isHovered?: boolean;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES: Record<"xs" | "sm" | "md" | "lg", string> = {
  xs: "size-10 sm:size-11",
  sm: "size-12 sm:size-14",
  md: "size-14 sm:size-16",
  lg: "size-16 sm:size-20",
};

function CrestNumber({
  value,
  fill = "#fef08a",
  stroke = "#7c2d12",
}: {
  value: string;
  fill?: string;
  stroke?: string;
}) {
  const fontSize = value.length >= 3 ? 21 : 25;
  return (
    <text
      x="50"
      y="56"
      textAnchor="middle"
      dominantBaseline="central"
      fontFamily="ui-sans-serif, system-ui, sans-serif"
      fontWeight="900"
      fontSize={fontSize}
      fill={fill}
      stroke={stroke}
      strokeWidth="3.5"
      paintOrder="stroke"
      letterSpacing="-0.5"
    >
      {value}
    </text>
  );
}

export function MilestoneBadgeEmblem({
  badgeKey,
  tier,
  earned = true,
  isHovered = false,
  size = "xs",
  className,
}: MilestoneBadgeEmblemProps) {
  const uid = useId().replace(/:/g, "");

  const goldGrad = `${uid}-gold`;
  const fireGrad = `${uid}-fire`;
  const skyGrad = `${uid}-sky`;
  const crimsonGrad = `${uid}-crimson`;
  const steelGrad = `${uid}-steel`;
  const bloomGrad = `${uid}-bloom`;
  const royalGrad = `${uid}-royal`;
  const emeraldGrad = `${uid}-emerald`;

  const renderStreakBadge = (
    days: "10" | "15" | "21" | "30" | "50" | "60" | "90" | "100",
    family: "workout" | "calorie" | "perfect"
  ) => {
    const wingGrad =
      family === "workout"
        ? skyGrad
        : family === "calorie"
          ? emeraldGrad
          : royalGrad;
    const coreGrad =
      family === "workout"
        ? crimsonGrad
        : family === "calorie"
          ? fireGrad
          : royalGrad;

    if (days === "10") {
      return (
        <g>
          <path
            d="M46 62 L14 40 L18 54 L28 62 L46 68 Z"
            fill={`url(#${wingGrad})`}
            stroke="#0f172a"
            strokeWidth="2.1"
            strokeLinejoin="round"
            className="kcalio-badge-wing-l"
          />
          <path
            d="M54 62 L86 40 L82 54 L72 62 L54 68 Z"
            fill={`url(#${wingGrad})`}
            stroke="#0f172a"
            strokeWidth="2.1"
            strokeLinejoin="round"
            className="kcalio-badge-wing-r"
          />
          <path
            d="M50 16 L72 30 L68 68 L50 84 L32 68 L28 30 Z"
            fill={`url(#${steelGrad})`}
            stroke="#0f172a"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path
            d="M50 23 L65 34 L62 64 L50 76 L38 64 L35 34 Z"
            fill={`url(#${coreGrad})`}
            className="kcalio-badge-pulse"
          />
          <CrestNumber value="10" />
        </g>
      );
    }

    if (days === "15") {
      return (
        <g>
          <g className="kcalio-badge-spin">
            {[0, 60, 120, 180, 240, 300].map((angle) => (
              <path
                key={angle}
                d="M50 8 L58 26 L50 44 L42 26 Z"
                fill={`url(#${wingGrad})`}
                stroke="#0f172a"
                strokeWidth="2"
                strokeLinejoin="round"
                transform={`rotate(${angle} 50 50)`}
              />
            ))}
          </g>
          <polygon
            points="50,20 74,36 74,64 50,80 26,64 26,36"
            fill={`url(#${goldGrad})`}
            stroke="#7c2d12"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <polygon
            points="50,27 67,39 67,61 50,73 33,61 33,39"
            fill={`url(#${coreGrad})`}
            className="kcalio-badge-pulse"
          />
          <CrestNumber value="15" />
        </g>
      );
    }

    if (days === "21") {
      return (
        <g>
          <path
            d="M24 58 L10 38 L22 38 L34 26 L46 44 Z"
            fill={`url(#${wingGrad})`}
            stroke="#0f172a"
            strokeWidth="2"
            strokeLinejoin="round"
            className="kcalio-badge-wing-l"
          />
          <path
            d="M76 58 L90 38 L78 38 L66 26 L54 44 Z"
            fill={`url(#${wingGrad})`}
            stroke="#0f172a"
            strokeWidth="2"
            strokeLinejoin="round"
            className="kcalio-badge-wing-r"
          />
          <polygon
            points="50,14 74,34 68,72 50,86 32,72 26,34"
            fill={`url(#${goldGrad})`}
            stroke="#7c2d12"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <polygon
            points="50,22 67,38 62,67 50,78 38,67 33,38"
            fill={`url(#${coreGrad})`}
            className="kcalio-badge-pulse"
          />
          <CrestNumber value="21" />
        </g>
      );
    }

    if (days === "30") {
      return (
        <g>
          {/* Royal Crown */}
          <path
            d="M28 30 L34 12 L44 22 L50 8 L56 22 L66 12 L72 30 Z"
            fill={`url(#${goldGrad})`}
            stroke="#7c2d12"
            strokeWidth="2.2"
            strokeLinejoin="round"
            className="kcalio-badge-flame"
          />
          {/* Laurel Side Wings */}
          <path
            d="M26 76 C14 64 14 42 26 28 L34 42 L28 58 Z"
            fill={`url(#${goldGrad})`}
            stroke="#7c2d12"
            strokeWidth="2"
            strokeLinejoin="round"
            className="kcalio-badge-wing-l"
          />
          <path
            d="M74 76 C86 64 86 42 74 28 L66 42 L72 58 Z"
            fill={`url(#${goldGrad})`}
            stroke="#7c2d12"
            strokeWidth="2"
            strokeLinejoin="round"
            className="kcalio-badge-wing-r"
          />
          <circle
            cx="50"
            cy="55"
            r="26"
            fill={`url(#${goldGrad})`}
            stroke="#7c2d12"
            strokeWidth="2.3"
          />
          <circle
            cx="50"
            cy="55"
            r="20"
            fill={`url(#${coreGrad})`}
            className="kcalio-badge-pulse"
          />
          <CrestNumber value="30" />
        </g>
      );
    }

    if (days === "50") {
      return (
        <g>
          {/* Phoenix Flame Aura */}
          <path
            d="M50 6 C64 20 78 32 74 54 C70 72 58 84 50 88 C42 84 30 72 26 54 C22 32 36 20 50 6 Z"
            fill={`url(#${fireGrad})`}
            stroke="#7c2d12"
            strokeWidth="2.2"
            strokeLinejoin="round"
            className="kcalio-badge-flame"
          />
          {/* Swept Dual Phoenix Wings */}
          <path
            d="M34 58 L8 32 L14 48 L6 54 L22 66 L36 68 Z"
            fill={`url(#${goldGrad})`}
            stroke="#7c2d12"
            strokeWidth="2"
            strokeLinejoin="round"
            className="kcalio-badge-wing-l"
          />
          <path
            d="M66 58 L92 32 L86 48 L94 54 L78 66 L64 68 Z"
            fill={`url(#${goldGrad})`}
            stroke="#7c2d12"
            strokeWidth="2"
            strokeLinejoin="round"
            className="kcalio-badge-wing-r"
          />
          <polygon
            points="50,24 72,44 64,74 36,74 28,44"
            fill={`url(#${coreGrad})`}
            stroke="#fef08a"
            strokeWidth="2.2"
            strokeLinejoin="round"
            className="kcalio-badge-pulse"
          />
          <CrestNumber value="50" />
        </g>
      );
    }

    if (days === "60") {
      return (
        <g>
          <g className="kcalio-badge-flame">
            <path
              d="M50 8 L64 24 L82 18 L74 44 L86 58 L66 70 L50 88 L34 70 L14 58 L26 44 L18 18 L36 24 Z"
              fill={`url(#${wingGrad})`}
              stroke="#0f172a"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
          </g>
          <circle
            cx="50"
            cy="52"
            r="25"
            fill={`url(#${goldGrad})`}
            stroke="#7c2d12"
            strokeWidth="2.3"
          />
          <circle
            cx="50"
            cy="52"
            r="19"
            fill={`url(#${coreGrad})`}
            className="kcalio-badge-pulse"
          />
          <CrestNumber value="60" />
        </g>
      );
    }

    if (days === "90") {
      return (
        <g>
          <path
            d="M28 28 L34 10 L50 22 L66 10 L72 28 Z"
            fill={`url(#${goldGrad})`}
            stroke="#7c2d12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M32 62 L8 34 L14 52 L10 64 L32 74 Z"
            fill={`url(#${wingGrad})`}
            stroke="#0f172a"
            strokeWidth="2"
            strokeLinejoin="round"
            className="kcalio-badge-wing-l"
          />
          <path
            d="M68 62 L92 34 L86 52 L90 64 L68 74 Z"
            fill={`url(#${wingGrad})`}
            stroke="#0f172a"
            strokeWidth="2"
            strokeLinejoin="round"
            className="kcalio-badge-wing-r"
          />
          <polygon
            points="50,22 75,44 68,78 32,78 25,44"
            fill={`url(#${goldGrad})`}
            stroke="#7c2d12"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <polygon
            points="50,29 67,46 61,72 39,72 33,46"
            fill={`url(#${coreGrad})`}
            className="kcalio-badge-pulse"
          />
          <CrestNumber value="90" />
        </g>
      );
    }

    // 100-Day Ascendant Crest
    return (
      <g>
        {/* Sunburst Rays */}
        <g className="kcalio-badge-spin">
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((angle) => (
            <path
              key={angle}
              d="M50 4 L54 20 L46 20 Z"
              fill={`url(#${goldGrad})`}
              stroke="#9a3412"
              strokeWidth="1.2"
              transform={`rotate(${angle} 50 52)`}
            />
          ))}
        </g>
        {/* Imperial Wings */}
        <path
          d="M30 56 L6 28 L12 48 L8 60 L26 70 L36 66 Z"
          fill={`url(#${wingGrad})`}
          stroke="#0f172a"
          strokeWidth="2.1"
          strokeLinejoin="round"
          className="kcalio-badge-wing-l"
        />
        <path
          d="M70 56 L94 28 L88 48 L92 60 L74 70 L64 66 Z"
          fill={`url(#${wingGrad})`}
          stroke="#0f172a"
          strokeWidth="2.1"
          strokeLinejoin="round"
          className="kcalio-badge-wing-r"
        />
        {/* Crown */}
        <path
          d="M32 28 L38 14 L50 24 L62 14 L68 28 Z"
          fill={`url(#${goldGrad})`}
          stroke="#7c2d12"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Diamond Core */}
        <polygon
          points="50,24 76,50 50,82 24,50"
          fill={`url(#${goldGrad})`}
          stroke="#7c2d12"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <polygon
          points="50,31 68,50 50,74 32,50"
          fill={`url(#${coreGrad})`}
          className="kcalio-badge-pulse"
        />
        <CrestNumber value="100" />
      </g>
    );
  };

  const renderArtwork = () => {
    switch (badgeKey) {
      case "FIRST_MEAL":
        return (
          <g>
            <g className="kcalio-badge-spin">
              {[0, 72, 144, 216, 288].map((angle) => (
                <path
                  key={angle}
                  d="M50 14 C61 24 62 39 50 48 C38 39 39 24 50 14 Z"
                  fill={`url(#${bloomGrad})`}
                  stroke="#9a3412"
                  strokeWidth="2.1"
                  strokeLinejoin="round"
                  transform={`rotate(${angle} 50 50)`}
                />
              ))}
            </g>
            <circle
              cx="50"
              cy="50"
              r="10"
              fill="#fef08a"
              stroke="#9a3412"
              strokeWidth="2"
              className="kcalio-badge-pulse"
            />
            <circle cx="50" cy="50" r="4.5" fill={`url(#${fireGrad})`} />
          </g>
        );

      case "CALORIE_STREAK_3":
        return (
          <g>
            <g className="kcalio-badge-spin">
              {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
                <path
                  key={angle}
                  d="M50 10 C59 23 59 38 50 48 C41 38 41 23 50 10 Z"
                  fill={`url(#${bloomGrad})`}
                  stroke="#9a3412"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  transform={`rotate(${angle} 50 50)`}
                />
              ))}
              {[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map((angle) => (
                <path
                  key={angle}
                  d="M50 20 C56 30 56 41 50 49 C44 41 44 30 50 20 Z"
                  fill={`url(#${goldGrad})`}
                  stroke="#9a3412"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                  transform={`rotate(${angle} 50 50)`}
                />
              ))}
            </g>
            <circle
              cx="50"
              cy="50"
              r="11"
              fill="#fef08a"
              stroke="#9a3412"
              strokeWidth="2.2"
              className="kcalio-badge-pulse"
            />
            <circle cx="50" cy="50" r="5" fill={`url(#${crimsonGrad})`} />
          </g>
        );

      case "CALORIE_STREAK_7":
        return (
          <g>
            <circle
              cx="50"
              cy="48"
              r="28"
              fill={`url(#${goldGrad})`}
              stroke="#9a3412"
              strokeWidth="2.2"
            />
            <path
              d="M32 30 A 24 24 0 0 1 68 30"
              fill="none"
              stroke="#fef08a"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M36 78 C20 68 16 46 26 26 C30 32 30 40 26 46 C31 52 32 60 28 66 C34 68 39 74 44 78 Z"
              fill={`url(#${goldGrad})`}
              stroke="#9a3412"
              strokeWidth="2"
              strokeLinejoin="round"
              className="kcalio-badge-wing-l"
            />
            <path
              d="M64 78 C80 68 84 46 74 26 C70 32 70 40 74 46 C69 52 68 60 72 66 C66 68 61 74 56 78 Z"
              fill={`url(#${goldGrad})`}
              stroke="#9a3412"
              strokeWidth="2"
              strokeLinejoin="round"
              className="kcalio-badge-wing-r"
            />
            <path
              d="M50 28 L55 41 L69 42 L58 51 L62 64 L50 56 L38 64 L42 51 L31 42 L45 41 Z"
              fill={`url(#${crimsonGrad})`}
              stroke="#7c2d12"
              strokeWidth="1.8"
              strokeLinejoin="round"
              className="kcalio-badge-pulse"
            />
          </g>
        );

      case "FIRST_WORKOUT":
        return (
          <g>
            <path
              d="M26 56 L18 46 L30 46 L36 32 L50 40 L64 32 L70 46 L82 46 L74 56 L50 82 Z"
              fill={`url(#${steelGrad})`}
              stroke="#0f172a"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <g className="kcalio-badge-flame">
              <path
                d="M50 16 C61 30 68 41 65 56 C62 67 56 71 50 71 C44 71 38 67 35 56 C32 41 39 30 50 16 Z"
                fill={`url(#${fireGrad})`}
                stroke="#7c2d12"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d="M50 36 C55 45 58 52 56 60 C54 65 46 65 44 60 C42 52 45 45 50 36 Z"
                fill="#fef08a"
              />
            </g>
          </g>
        );

      case "WORKOUT_STREAK_3":
        return (
          <g>
            <path
              d="M48 64 C32 62 16 50 12 28 C16 20 22 20 25 27 C27 21 33 21 35 28 C39 24 44 27 46 34 L50 48 Z"
              fill={`url(#${skyGrad})`}
              stroke="#0f172a"
              strokeWidth="2.2"
              strokeLinejoin="round"
              className="kcalio-badge-wing-l"
            />
            <path
              d="M52 64 C68 62 84 50 88 28 C84 20 78 20 75 27 C73 21 67 21 65 28 C61 24 56 27 54 34 L50 48 Z"
              fill={`url(#${skyGrad})`}
              stroke="#0f172a"
              strokeWidth="2.2"
              strokeLinejoin="round"
              className="kcalio-badge-wing-r"
            />
            <path
              d="M42 66 L50 86 L58 66 Z"
              fill={`url(#${skyGrad})`}
              stroke="#0f172a"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <g className="kcalio-badge-pulse">
              <path
                d="M50 20 L68 66 L50 58 L32 66 Z"
                fill={`url(#${goldGrad})`}
                stroke="#7c2d12"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d="M50 28 L61 60 L50 54 L39 60 Z"
                fill={`url(#${crimsonGrad})`}
              />
            </g>
          </g>
        );

      case "WORKOUT_STREAK_7":
        return (
          <g>
            <g className="kcalio-badge-wing-l">
              <path
                d="M48 56 L12 36 L8 46 L20 52 L14 60 L28 64 L24 72 L46 66 Z"
                fill={`url(#${goldGrad})`}
                stroke="#7c2d12"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d="M18 44 L42 56 M24 56 L42 61"
                stroke="#fef08a"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
            <g className="kcalio-badge-wing-r">
              <path
                d="M52 56 L88 36 L92 46 L80 52 L86 60 L72 64 L76 72 L54 66 Z"
                fill={`url(#${goldGrad})`}
                stroke="#7c2d12"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d="M82 44 L58 56 M76 56 L58 61"
                stroke="#fef08a"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
            <g className="kcalio-badge-pulse">
              <path
                d="M50 22 L62 76 L50 66 L38 76 Z"
                fill={`url(#${goldGrad})`}
                stroke="#7c2d12"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d="M50 30 L57 69 L50 62 L43 69 Z"
                fill={`url(#${crimsonGrad})`}
              />
            </g>
          </g>
        );

      case "PERFECT_DAY_1":
        return (
          <g>
            <path
              d="M20 44 L10 52 L24 68 L50 84 L76 68 L90 52 L80 44 L50 64 Z"
              fill={`url(#${skyGrad})`}
              stroke="#0f172a"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <g className="kcalio-badge-flame">
              <path
                d="M50 10 C56 22 61 28 65 20 C69 32 75 40 73 56 C71 70 60 78 50 78 C40 78 29 70 27 56 C25 40 31 30 35 22 C38 28 42 29 44 22 Z"
                fill={`url(#${goldGrad})`}
                stroke="#9a3412"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d="M50 28 C55 38 61 42 63 36 C66 47 67 57 62 66 C57 72 43 72 38 66 C33 57 34 47 38 38 C41 43 46 40 50 28 Z"
                fill={`url(#${crimsonGrad})`}
              />
            </g>
            <path
              d="M44 48 L52 44 L54 44 L54 84 L45 84 L45 55 L40 58 Z"
              fill={`url(#${goldGrad})`}
              stroke="#7c2d12"
              strokeWidth="2.2"
              strokeLinejoin="round"
              className="kcalio-badge-pulse"
            />
          </g>
        );

      case "PERFECT_STREAK_3":
        return (
          <g>
            <g className="kcalio-badge-spin">
              {[0, 120, 240].map((angle) => (
                <path
                  key={angle}
                  d="M50 8 L62 34 L50 50 L38 34 Z"
                  fill={`url(#${royalGrad})`}
                  stroke="#0f172a"
                  strokeWidth="2.1"
                  strokeLinejoin="round"
                  transform={`rotate(${angle} 50 52)`}
                />
              ))}
            </g>
            <circle
              cx="50"
              cy="52"
              r="20"
              fill={`url(#${goldGrad})`}
              stroke="#7c2d12"
              strokeWidth="2.2"
              className="kcalio-badge-pulse"
            />
            <CrestNumber value="3" />
          </g>
        );

      case "PERFECT_STREAK_7":
        return (
          <g>
            <path
              d="M44 10 C54 22 58 32 54 46 L78 44 L66 62 L76 68 L52 78 L30 56 C24 38 32 22 44 10 Z"
              fill={`url(#${crimsonGrad})`}
              stroke="#7c2d12"
              strokeWidth="2.2"
              strokeLinejoin="round"
              className="kcalio-badge-flame"
            />
            <path
              d="M68 18 L52 44 L64 46 L34 88 L42 62 L28 60 Z"
              fill={`url(#${goldGrad})`}
              stroke="#9a3412"
              strokeWidth="2"
              strokeLinejoin="round"
              className="kcalio-badge-pulse"
            />
            <path
              d="M32 30 L68 30 L68 56 C68 69 50 78 50 78 C50 78 32 69 32 56 Z"
              fill={`url(#${steelGrad})`}
              stroke="#0f172a"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path
              d="M38 36 L62 36 L62 55 C62 64 50 71 50 71 C50 71 38 64 38 55 Z"
              fill={`url(#${fireGrad})`}
            />
            <path
              d="M50 36 L62 36 L62 55 C62 64 50 71 50 71 Z"
              fill="#ea580c"
              opacity="0.6"
            />
          </g>
        );

      // New 10, 15, 30, 50, 100 Day Streak Badges
      case "WORKOUT_STREAK_10":
        return renderStreakBadge("10", "workout");
      case "WORKOUT_STREAK_15":
        return renderStreakBadge("15", "workout");
      case "WORKOUT_STREAK_21":
        return renderStreakBadge("21", "workout");
      case "WORKOUT_STREAK_30":
        return renderStreakBadge("30", "workout");
      case "WORKOUT_STREAK_50":
        return renderStreakBadge("50", "workout");
      case "WORKOUT_STREAK_60":
        return renderStreakBadge("60", "workout");
      case "WORKOUT_STREAK_90":
        return renderStreakBadge("90", "workout");
      case "WORKOUT_STREAK_100":
        return renderStreakBadge("100", "workout");

      case "CALORIE_STREAK_10":
        return renderStreakBadge("10", "calorie");
      case "CALORIE_STREAK_15":
        return renderStreakBadge("15", "calorie");
      case "CALORIE_STREAK_21":
        return renderStreakBadge("21", "calorie");
      case "CALORIE_STREAK_30":
        return renderStreakBadge("30", "calorie");
      case "CALORIE_STREAK_50":
        return renderStreakBadge("50", "calorie");
      case "CALORIE_STREAK_60":
        return renderStreakBadge("60", "calorie");
      case "CALORIE_STREAK_90":
        return renderStreakBadge("90", "calorie");
      case "CALORIE_STREAK_100":
        return renderStreakBadge("100", "calorie");

      case "PERFECT_STREAK_10":
        return renderStreakBadge("10", "perfect");
      case "PERFECT_STREAK_15":
        return renderStreakBadge("15", "perfect");
      case "PERFECT_STREAK_21":
        return renderStreakBadge("21", "perfect");
      case "PERFECT_STREAK_30":
        return renderStreakBadge("30", "perfect");
      case "PERFECT_STREAK_50":
        return renderStreakBadge("50", "perfect");
      case "PERFECT_STREAK_60":
        return renderStreakBadge("60", "perfect");
      case "PERFECT_STREAK_90":
        return renderStreakBadge("90", "perfect");
      case "PERFECT_STREAK_100":
        return renderStreakBadge("100", "perfect");

      // Volume Milestone Badges
      case "MEAL_LOGGER_10":
      case "MEAL_LOGGER_50":
      case "MEAL_LOGGER_250":
      case "MEAL_LOGGER_500": {
        const val = badgeKey.replace("MEAL_LOGGER_", "");
        return (
          <g>
            <g className="kcalio-badge-spin">
              {[0, 60, 120, 180, 240, 300].map((angle) => (
                <path
                  key={angle}
                  d="M50 10 C58 22 58 34 50 44 C42 34 42 22 50 10 Z"
                  fill={`url(#${bloomGrad})`}
                  stroke="#9a3412"
                  strokeWidth="1.9"
                  transform={`rotate(${angle} 50 50)`}
                />
              ))}
            </g>
            <circle
              cx="50"
              cy="50"
              r="22"
              fill={`url(#${emeraldGrad})`}
              stroke="#0f172a"
              strokeWidth="2.2"
              className="kcalio-badge-pulse"
            />
            <CrestNumber value={val} />
          </g>
        );
      }

      case "WORKOUT_FINISHER_10":
      case "WORKOUT_FINISHER_50":
      case "WORKOUT_FINISHER_100":
      case "WORKOUT_FINISHER_250": {
        const val = badgeKey.replace("WORKOUT_FINISHER_", "");
        return (
          <g>
            <path
              d="M28 58 L10 38 L16 54 L28 66 Z"
              fill={`url(#${skyGrad})`}
              stroke="#0f172a"
              strokeWidth="2"
              strokeLinejoin="round"
              className="kcalio-badge-wing-l"
            />
            <path
              d="M72 58 L90 38 L84 54 L72 66 Z"
              fill={`url(#${skyGrad})`}
              stroke="#0f172a"
              strokeWidth="2"
              strokeLinejoin="round"
              className="kcalio-badge-wing-r"
            />
            <polygon
              points="50,14 74,34 68,74 50,86 32,74 26,34"
              fill={`url(#${goldGrad})`}
              stroke="#7c2d12"
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            <polygon
              points="50,22 66,37 61,68 50,78 39,68 34,37"
              fill={`url(#${crimsonGrad})`}
              className="kcalio-badge-pulse"
            />
            <CrestNumber value={val} />
          </g>
        );
      }

      case "FIRST_METRIC":
      case "WEIGHT_LOGGER_7":
      case "WEIGHT_LOGGER_30":
      case "WEIGHT_LOGGER_60": {
        const val =
          badgeKey === "FIRST_METRIC"
            ? "1"
            : badgeKey.replace("WEIGHT_LOGGER_", "");
        return (
          <g>
            <path
              d="M24 46 L10 36 L18 58 L32 72 L50 82 L68 72 L82 58 L90 36 L76 46 Z"
              fill={`url(#${royalGrad})`}
              stroke="#0f172a"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <circle
              cx="50"
              cy="50"
              r="22"
              fill={`url(#${goldGrad})`}
              stroke="#7c2d12"
              strokeWidth="2.2"
              className="kcalio-badge-pulse"
            />
            <CrestNumber value={val} />
          </g>
        );
      }

      // Volume Milestone Badges
      case "MEAL_LOGGER_25":
        return (
          <g>
            <circle
              cx="50"
              cy="50"
              r="30"
              fill={`url(#${emeraldGrad})`}
              stroke="#0f172a"
              strokeWidth="2.2"
            />
            <circle
              cx="50"
              cy="50"
              r="23"
              fill={`url(#${bloomGrad})`}
              className="kcalio-badge-pulse"
            />
            <CrestNumber value="25" />
          </g>
        );

      case "MEAL_LOGGER_100":
        return (
          <g>
            <g className="kcalio-badge-spin">
              {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
                <path
                  key={angle}
                  d="M50 8 L58 26 L50 38 L42 26 Z"
                  fill={`url(#${goldGrad})`}
                  stroke="#7c2d12"
                  strokeWidth="1.8"
                  transform={`rotate(${angle} 50 50)`}
                />
              ))}
            </g>
            <circle
              cx="50"
              cy="50"
              r="24"
              fill={`url(#${emeraldGrad})`}
              stroke="#0f172a"
              strokeWidth="2.2"
              className="kcalio-badge-pulse"
            />
            <CrestNumber value="100" />
          </g>
        );

      case "WORKOUT_FINISHER_25":
        return (
          <g>
            <path
              d="M20 50 L10 38 L22 36 L34 22 L50 28 L66 22 L78 36 L90 38 L80 50 L68 78 L50 86 L32 78 Z"
              fill={`url(#${skyGrad})`}
              stroke="#0f172a"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <polygon
              points="50,24 72,44 64,72 36,72 28,44"
              fill={`url(#${crimsonGrad})`}
              stroke="#fef08a"
              strokeWidth="2"
              className="kcalio-badge-pulse"
            />
            <CrestNumber value="25" />
          </g>
        );

      case "PERFECT_BMI":
        return (
          <g>
            <path
              d="M24 52 L10 38 L18 56 L30 70 L50 82 L70 70 L82 56 L90 38 L76 52 Z"
              fill={`url(#${emeraldGrad})`}
              stroke="#0f172a"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <polygon
              points="50,14 74,30 74,64 50,82 26,64 26,30"
              fill={`url(#${goldGrad})`}
              stroke="#7c2d12"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <polygon
              points="50,21 67,34 67,60 50,74 33,60 33,34"
              fill={`url(#${emeraldGrad})`}
              className="kcalio-badge-pulse"
            />
            <CrestNumber value="BMI" />
          </g>
        );

      case "OPTIMAL_BMR":
        return (
          <g>
            <g className="kcalio-badge-spin">
              {[0, 60, 120, 180, 240, 300].map((angle) => (
                <path
                  key={angle}
                  d="M50 8 L58 25 L50 40 L42 25 Z"
                  fill={`url(#${fireGrad})`}
                  stroke="#7c2d12"
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                  transform={`rotate(${angle} 50 50)`}
                />
              ))}
            </g>
            <circle
              cx="50"
              cy="50"
              r="24"
              fill={`url(#${goldGrad})`}
              stroke="#7c2d12"
              strokeWidth="2.2"
            />
            <circle
              cx="50"
              cy="50"
              r="18"
              fill={`url(#${crimsonGrad})`}
              className="kcalio-badge-pulse"
            />
            <CrestNumber value="BMR" />
          </g>
        );

      case "BODY_BALANCE_MASTER":
        return (
          <g>
            <path
              d="M46 60 L12 36 L16 52 L28 62 L46 68 Z"
              fill={`url(#${emeraldGrad})`}
              stroke="#0f172a"
              strokeWidth="2.1"
              strokeLinejoin="round"
              className="kcalio-badge-wing-l"
            />
            <path
              d="M54 60 L88 36 L84 52 L72 62 L54 68 Z"
              fill={`url(#${emeraldGrad})`}
              stroke="#0f172a"
              strokeWidth="2.1"
              strokeLinejoin="round"
              className="kcalio-badge-wing-r"
            />
            <polygon
              points="50,14 76,50 50,86 24,50"
              fill={`url(#${goldGrad})`}
              stroke="#7c2d12"
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            <polygon
              points="50,23 67,50 50,77 33,50"
              fill={`url(#${royalGrad})`}
              className="kcalio-badge-pulse"
            />
            <CrestNumber value="100%" />
          </g>
        );

      case "GOAL_WEIGHT_ACHIEVED":
        return (
          <g>
            <circle
              cx="50"
              cy="50"
              r="34"
              fill={`url(#${royalGrad})`}
              stroke="#0f172a"
              strokeWidth="2.2"
            />
            <circle
              cx="50"
              cy="50"
              r="25"
              fill={`url(#${goldGrad})`}
              stroke="#7c2d12"
              strokeWidth="2"
            />
            <circle
              cx="50"
              cy="50"
              r="16"
              fill={`url(#${emeraldGrad})`}
              className="kcalio-badge-pulse"
            />
            <CrestNumber value="GOAL" />
          </g>
        );

      case "SUSTAINABLE_GOAL":
        return (
          <g>
            <path
              d="M50 14 L78 28 L72 66 L50 86 L28 66 L22 28 Z"
              fill={`url(#${skyGrad})`}
              stroke="#0f172a"
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            <path
              d="M50 22 L70 33 L65 62 L50 77 L35 62 L30 33 Z"
              fill={`url(#${emeraldGrad})`}
              className="kcalio-badge-pulse"
            />
            <CrestNumber value="KCAL" />
          </g>
        );

      case "WEIGHT_LOGGER_10":
        return (
          <g>
            <path
              d="M22 44 L10 34 L18 58 L32 74 L50 84 L68 74 L82 58 L90 34 L78 44 Z"
              fill={`url(#${royalGrad})`}
              stroke="#0f172a"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <polygon
              points="50,18 74,42 64,74 36,74 26,42"
              fill={`url(#${goldGrad})`}
              stroke="#7c2d12"
              strokeWidth="2.2"
              className="kcalio-badge-pulse"
            />
            <CrestNumber value="10" />
          </g>
        );

      case "WEIGHT_LOGGER":
      default:
        return (
          <g>
            <path
              d="M28 52 L10 38 L18 52 L12 60 L26 68 L36 62 Z"
              fill={`url(#${crimsonGrad})`}
              stroke="#1e293b"
              strokeWidth="2.2"
              strokeLinejoin="round"
              className="kcalio-badge-wing-l"
            />
            <path
              d="M72 52 L90 38 L82 52 L88 60 L74 68 L64 62 Z"
              fill={`url(#${crimsonGrad})`}
              stroke="#1e293b"
              strokeWidth="2.2"
              strokeLinejoin="round"
              className="kcalio-badge-wing-r"
            />
            <path
              d="M50 8 C63 22 72 34 69 52 C66 66 56 72 50 72 C44 72 34 66 31 52 C28 36 39 24 44 16 C45 22 47 25 49 25 C48 18 49 12 50 8 Z"
              fill={`url(#${skyGrad})`}
              stroke="#0f172a"
              strokeWidth="2.2"
              strokeLinejoin="round"
              className="kcalio-badge-flame"
            />
            <g className="kcalio-badge-pulse">
              <path
                d="M50 22 L57.5 41 L78 42.5 L62 55.5 L67 76 L50 64.5 L33 76 L38 55.5 L22 42.5 L42.5 41 Z"
                fill={`url(#${goldGrad})`}
                stroke="#7c2d12"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d="M50 26 L50 62 L36 72 L40 55 L26 44 L44 43 Z"
                fill="#fef08a"
                opacity="0.45"
              />
            </g>
          </g>
        );
    }
  };

  return (
    <div
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center select-none",
        SIZE_CLASSES[size],
        isHovered && "kcalio-badge-active",
        !earned && "opacity-45 grayscale contrast-75",
        className
      )}
    >
      <div className="kcalio-badge-root relative flex size-full items-center justify-center transition-transform duration-200">
        {earned && isHovered && (
          <div
            aria-hidden="true"
            className={cn(
              "kcalio-badge-aura pointer-events-none absolute -inset-1 rounded-full blur-md",
              tier === "gold"
                ? "bg-amber-400/55 dark:bg-amber-400/40"
                : tier === "silver"
                  ? "bg-sky-400/50 dark:bg-sky-400/35"
                  : "bg-orange-400/50 dark:bg-orange-400/35"
            )}
          />
        )}

        <svg
          viewBox="0 0 100 100"
          className="relative z-10 size-full overflow-visible drop-shadow-sm"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={goldGrad} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="45%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#ea580c" />
            </linearGradient>
            <linearGradient id={fireGrad} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="50%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#dc2626" />
            </linearGradient>
            <linearGradient id={skyGrad} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#bae6fd" />
              <stop offset="50%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
            <linearGradient id={crimsonGrad} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f87171" />
              <stop offset="50%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#991b1b" />
            </linearGradient>
            <linearGradient id={steelGrad} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e2e8f0" />
              <stop offset="50%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
            <linearGradient id={bloomGrad} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fed7aa" />
              <stop offset="50%" stopColor="#fb923c" />
              <stop offset="100%" stopColor="#c2410c" />
            </linearGradient>
            <linearGradient id={royalGrad} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e9d5ff" />
              <stop offset="50%" stopColor="#a855f7" />
              <stop offset="100%" stopColor="#6b21a8" />
            </linearGradient>
            <linearGradient id={emeraldGrad} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#a7f3d0" />
              <stop offset="50%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>
          </defs>

          {renderArtwork()}

          {earned && isHovered && (
            <g>
              <path
                d="M16 18 L18 23 L23 25 L18 27 L16 32 L14 27 L9 25 L14 23 Z"
                fill="#fde047"
                className="kcalio-badge-sparkle"
              />
              <path
                d="M84 16 L85.5 19.5 L89 21 L85.5 22.5 L84 26 L82.5 22.5 L79 21 L82.5 19.5 Z"
                fill="#38bdf8"
                className="kcalio-badge-sparkle-delay"
              />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
