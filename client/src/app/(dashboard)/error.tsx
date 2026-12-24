"use client";

import { useEffect } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Dashboard route error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[50vh] items-center justify-center p-4">
      <div
        role="alert"
        className="w-full max-w-md space-y-4 rounded-2xl border border-destructive/30 bg-card p-6 text-center shadow-xs"
      >
        <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertCircle className="size-5" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-foreground">
            Unable to render this page
          </h2>
          <p className="text-sm text-muted-foreground">
            Please retry or refresh the page to continue.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => reset()}
          className="min-h-11 gap-2"
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          Retry
        </Button>
      </div>
    </div>
  );
}
