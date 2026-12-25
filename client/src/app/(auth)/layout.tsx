import type { ReactNode } from "react";
import Image from "next/image";
import { Flame, Leaf, ShieldCheck, UtensilsCrossed } from "lucide-react";
import { AuthThemeToggler } from "@/components/AuthThemeToggler";
import { APP_NAME } from "@/lib/env";

const BRAND_POINTS = [
  { icon: UtensilsCrossed, label: "Bangladeshi & home-cooked meals" },
  { icon: Flame, label: "Portion-precise calorie tracking" },
  { icon: ShieldCheck, label: "Your data stays safe with us" },
] as const;

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="kcalio-page-enter relative flex min-h-dvh flex-col bg-background text-foreground lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* Decorative mint / lime washes (both themes via semantic tokens) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 right-0 h-105 w-180 translate-x-1/3 rounded-full bg-lime-400/10 blur-3xl dark:bg-lime-400/5" />
        <div className="absolute -bottom-48 left-1/3 h-96 w-96 rounded-full bg-primary/10 blur-3xl" />
      </div>

      {/* Brand panel — split layout on lg, hidden on smaller screens */}
      <aside
        aria-hidden="true"
        className="kcalio-card-enter relative z-10 m-4 mr-0 hidden overflow-hidden rounded-3xl bg-linear-to-br from-emerald-950 via-emerald-900 to-emerald-700 text-white shadow-2xl shadow-emerald-950/20 lg:flex lg:flex-col lg:justify-between dark:from-emerald-950 dark:via-[#0a1f1a] dark:to-emerald-900 dark:shadow-black/50"
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-24 -right-24 size-80 rounded-full bg-lime-400/20 blur-3xl" />
          <div className="absolute -bottom-32 -left-20 size-96 rounded-full bg-emerald-400/20 blur-3xl" />
          <div className="absolute top-1/3 -right-16 size-56 rounded-full border border-lime-300/20" />
          <div className="absolute top-1/3 -right-6 size-36 rounded-full border border-lime-300/10" />
        </div>

        <div className="relative flex items-center gap-3 p-8 xl:p-10">
          <div className="flex h-12 items-center justify-center overflow-hidden rounded-2xl bg-white px-3 shadow-md">
            <Image
              src="/logo/logo.webp"
              alt=""
              width={132}
              height={40}
              className="h-9 w-auto object-contain"
              priority
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-lg leading-tight font-bold tracking-tight">
              {APP_NAME}
            </p>
            <p className="text-xs text-emerald-100/80">
              Your Calories, Under Control
            </p>
          </div>
        </div>

        <div className="relative flex flex-col items-center px-8 py-6 text-center xl:px-12">
          {/* Calorie-ring style decorative panel */}
          <div className="relative flex size-60 items-center justify-center xl:size-64">
            <svg
              viewBox="0 0 200 200"
              className="absolute inset-0 size-full -rotate-90"
              focusable="false"
            >
              <circle
                cx="100"
                cy="100"
                r="88"
                fill="none"
                strokeWidth="13"
                className="stroke-white/15"
              />
              <circle
                cx="100"
                cy="100"
                r="88"
                fill="none"
                strokeWidth="13"
                strokeLinecap="round"
                strokeDasharray="553"
                strokeDashoffset="138"
                className="stroke-lime-400 drop-shadow-[0_0_12px_rgba(163,230,53,0.55)]"
              />
            </svg>
            <div className="flex flex-col items-center gap-1.5 px-8">
              <span className="flex size-12 items-center justify-center rounded-full bg-lime-400/15 text-lime-300 ring-1 ring-lime-300/30">
                <Leaf className="size-6" />
              </span>
              <p className="text-2xl leading-tight font-bold tracking-tight">
                Track smarter.
                <br />
                Live healthier.
              </p>
              <span className="mt-1 rounded-full bg-lime-400 px-3 py-1 text-[11px] font-bold tracking-wide text-emerald-950 uppercase">
                Personal Nutrition Studio
              </span>
            </div>
          </div>

          <p className="mt-7 max-w-sm text-sm leading-relaxed text-emerald-50/85">
            Bangladeshi &amp; home-cooked meal calorie tracking with portion
            precision — built around the food you actually eat.
          </p>

          <ul className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {BRAND_POINTS.map((point) => (
              <li
                key={point.label}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-emerald-50 backdrop-blur"
              >
                <point.icon className="size-3.5 text-lime-300" />
                {point.label}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative p-8 text-center text-xs text-emerald-100/70 xl:p-10">
          {APP_NAME} · Your Calories, Under Control
        </p>
      </aside>

      {/* Form column */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col justify-between">
        <header className="flex items-center justify-between gap-3 px-4 py-4 sm:px-8 sm:py-5">
          <div className="flex min-w-0 items-center gap-2.5 lg:invisible">
            <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border/60 bg-white shadow-sm">
              <Image
                src="/logo/l.webp"
                alt={`${APP_NAME} logo`}
                width={40}
                height={40}
                className="size-full object-contain p-0.5"
                priority
              />
            </div>
            <div className="min-w-0">
              <span className="block truncate text-base leading-tight font-bold tracking-tight text-foreground">
                {APP_NAME}
              </span>
              <p className="truncate text-[11px] leading-tight text-muted-foreground">
                Your Calories, Under Control
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <AuthThemeToggler />
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center px-4 py-6 sm:px-6 sm:py-8">
          <div className="w-full max-w-md min-w-0">{children}</div>
        </main>

        <footer className="px-4 py-4 text-center text-xs text-balance text-muted-foreground sm:px-8">
          Bangladeshi &amp; home-cooked meal calorie tracking with portion
          precision.
        </footer>
      </div>
    </div>
  );
}
