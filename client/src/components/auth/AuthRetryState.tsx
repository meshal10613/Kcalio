"use client";

import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AuthRetryStateProps {
  httpStatus?: number;
}

export function AuthRetryState({ httpStatus }: AuthRetryStateProps) {
  const isRateLimited = httpStatus === 429;

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
        <h1 className="text-lg font-semibold text-foreground">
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
          className="mt-5 w-full"
          onClick={() => window.location.reload()}
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Retry
        </Button>
      </div>
    </div>
  );
}
