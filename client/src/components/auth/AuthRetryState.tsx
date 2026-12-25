"use client";

import { RefreshCw, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AuthRetryStateProps {
  httpStatus?: number;
}

export function AuthRetryState({ httpStatus }: AuthRetryStateProps) {
  const isRateLimited = httpStatus === 429;

  return (
    <div className="kcalio-page-enter flex min-h-dvh items-center justify-center bg-background px-4 py-8">
      <div className="kcalio-card-enter w-full max-w-md min-w-0 rounded-3xl border border-border/70 bg-card p-6 text-center shadow-xl shadow-emerald-950/5 sm:p-8 dark:shadow-black/30">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-lime-400/15 text-emerald-700 ring-1 ring-lime-500/25 dark:text-lime-300" aria-hidden="true">
          <ShieldAlert className="size-6" />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-balance text-foreground">
          {isRateLimited
            ? "Too many requests right now"
            : "Temporarily unable to verify your session"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {isRateLimited
            ? "You are still signed in, but the server asked us to slow down briefly. Please wait a moment and try again."
            : "You are still signed in, but we could not reach the server to load your profile. Please try again."}
        </p>
        <Button
          type="button"
          className="mt-6 h-11 w-full rounded-xl bg-lime-400 font-semibold text-emerald-950 shadow-md shadow-lime-500/25 transition hover:bg-lime-300 focus-visible:ring-2 focus-visible:ring-lime-500 focus-visible:ring-offset-2 dark:shadow-lime-400/10"
          onClick={() => window.location.reload()}
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          Retry
        </Button>
      </div>
    </div>
  );
}
