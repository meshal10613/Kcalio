import type { ReactNode } from "react";
import Image from "next/image";
import { AuthThemeToggler } from "@/components/AuthThemeToggler";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { APP_NAME } from "@/lib/env";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col justify-between bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 left-1/2 h-105 w-180 -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
      </div>

      <header className="relative z-10 flex items-center justify-between px-6 py-5 sm:px-8">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-white shadow-sm">
            <Image
              src="/logo/l.webp"
              alt={`${APP_NAME} logo`}
              width={36}
              height={36}
              className="size-full object-contain p-0.5"
              priority
            />
          </div>
          <div>
            <span className="text-base font-semibold tracking-tight text-foreground">
              {APP_NAME}
            </span>
            <p className="text-[11px] leading-none text-muted-foreground">
              Personal Nutrition Studio
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <AuthThemeToggler />
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-md">{children}</div>
      </main>

      <footer className="relative z-10 px-6 py-4 text-center text-xs text-muted-foreground">
        Bangladeshi &amp; home-cooked meal calorie tracking with portion precision.
      </footer>
    </div>
  );
}
