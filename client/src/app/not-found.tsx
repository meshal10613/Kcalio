import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <div className="mb-5 flex size-14 items-center justify-center rounded-2xl border border-border/80 bg-card shadow-sm">
        <Compass className="size-7 text-primary" aria-hidden="true" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-widest text-primary">
        404 — Page Not Found
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
        We could not find that page
      </h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        The route you requested does not exist or may have been moved. Return to
        your nutrition dashboard to continue tracking your meals.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Button asChild>
          <Link href="/dashboard">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to Dashboard
          </Link>
        </Button>
      </div>
    </main>
  );
}
