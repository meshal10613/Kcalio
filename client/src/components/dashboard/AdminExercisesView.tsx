"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Dumbbell, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { SkeletonCardGrid, SkeletonRegion } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WorkoutVideoPlayer } from "@/components/workouts/WorkoutVideoPlayer";
import { WORKOUT_SPLIT_META, cn } from "@/lib/utils";
import {
  useGetCatalogExercisesQuery,
  useSyncGithubExercisesMutation,
} from "@/store/api/workoutsApi";
import { WorkoutEnvironment } from "@/types/enum";

export function AdminExercisesView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlTab = searchParams.get("_tab");
  const envFilter =
    urlTab === WorkoutEnvironment.GYM
      ? WorkoutEnvironment.GYM
      : WorkoutEnvironment.HOME;

  function handleTabChange(nextEnv: WorkoutEnvironment) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("_tab", nextEnv);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  const [search, setSearch] = useState("");

  const { data, isLoading, isError, refetch } = useGetCatalogExercisesQuery({
    environment: envFilter,
    search: search.trim() || undefined,
  });
  const [syncGithub, { isLoading: isSyncing }] =
    useSyncGithubExercisesMutation();

  const exercises = data?.exercises ?? [];

  async function handleSync() {
    try {
      const res = await syncGithub().unwrap();
      toast.success(`Synced ${res.syncedCount} exercises from GitHub.`);
    } catch {
      toast.error("Failed to sync exercises from GitHub.");
    }
  }

  return (
    <div className="kcalio-page-enter w-full min-w-0 space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 sm:items-center">
        <div>
          <p className="inline-flex w-fit items-center rounded-full bg-lime-400/25 px-3 py-1 text-[11px] font-bold tracking-wider text-emerald-800 uppercase dark:bg-lime-400/15 dark:text-lime-300">
            Administrator Controls
          </p>
          <h1 className="flex items-center gap-2 mt-2 flex-wrap text-2xl font-bold tracking-tight text-balance text-foreground sm:text-3xl">
            <Dumbbell className="size-8 shrink-0 rounded-2xl bg-lime-400/25 p-1.5 text-emerald-700 dark:text-lime-300" aria-hidden="true" />
            Workout Catalog (GitHub Linked)
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-pretty text-muted-foreground">
            All Home &amp; Gym exercises stream directly from the configured GitHub repository.
          </p>
        </div>

        <Button
          type="button"
          disabled={isSyncing}
          onClick={() => void handleSync()}
          className="min-h-11 gap-1.5 rounded-full bg-lime-400 px-5 font-semibold text-emerald-950 shadow-[0_10px_24px_-10px_rgb(163_230_53/0.9)] hover:bg-lime-300 focus-visible:ring-lime-400/60"
        >
          <RefreshCw
            className={cn("size-4", isSyncing && "animate-spin")}
            aria-hidden="true"
          />
          Sync from GitHub
        </Button>
      </div>

      <Card className="kcalio-card-enter kcalio-hover-lift min-w-0 rounded-3xl border border-border/70 bg-card text-card-foreground shadow-[0_18px_45px_-24px_rgb(6_78_59/0.28)] dark:shadow-[0_18px_45px_-20px_rgb(163_230_53/0.16)]" style={{ animationDelay: "70ms" }}>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">
              Catalog Exercises ({exercises.length})
            </CardTitle>
            <CardDescription>
              Filter by Home or Gym environment
            </CardDescription>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <Tabs
              value={envFilter}
              onValueChange={(v) => handleTabChange(v as WorkoutEnvironment)}
            >
              <TabsList className="min-h-12 rounded-full bg-accent p-1">
                <TabsTrigger value={WorkoutEnvironment.HOME} className="min-h-10 rounded-full px-4 font-semibold data-active:bg-lime-400 data-active:text-emerald-950 dark:data-active:bg-lime-400 dark:data-active:text-emerald-950">Home</TabsTrigger>
                <TabsTrigger value={WorkoutEnvironment.GYM} className="min-h-10 rounded-full px-4 font-semibold data-active:bg-lime-400 data-active:text-emerald-950 dark:data-active:bg-lime-400 dark:data-active:text-emerald-950">Gym</TabsTrigger>
              </TabsList>
            </Tabs>
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search exercises..."
              aria-label="Search exercises"
              className="min-h-11 w-full min-w-0 flex-1 rounded-full border-border bg-background/60 px-4 text-sm focus-visible:ring-lime-400/50 sm:w-52 sm:flex-none"
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <SkeletonRegion label="Loading exercise catalog">
              <SkeletonCardGrid count={6} />
            </SkeletonRegion>
          ) : isError ? (
            <QueryErrorState
              title="Unable to load exercise catalog"
              onRetry={() => void refetch()}
              compact
            />
          ) : exercises.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border bg-accent/40 p-8 text-center text-sm text-muted-foreground">
              No exercises found. Click &ldquo;Sync from GitHub&rdquo; to populate.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {exercises.map((ex, index) => {
                const splitMeta = WORKOUT_SPLIT_META[ex.split];
                return (
                  <div
                    key={ex.id}
                    className="kcalio-card-enter kcalio-hover-lift flex min-w-0 flex-col gap-3 overflow-hidden rounded-3xl border border-border/70 bg-card p-3.5 shadow-xs"
                    style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
                  >
                    <WorkoutVideoPlayer
                      videoPath={ex.videoPath}
                      posterPath={ex.posterPath}
                      animationKey={ex.animationKey}
                      name={ex.name}
                      cues={ex.cues}
                    />
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Badge
                          variant="outline"
                          className={cn("rounded-full", splitMeta.badgeClass)}
                        >
                          {splitMeta.shortLabel}
                        </Badge>
                        <Badge variant="secondary" className="rounded-full text-[10px]">
                          {ex.equipment}
                        </Badge>
                      </div>
                      <p className="mt-2 truncate text-sm font-semibold text-foreground">
                        {ex.name}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {ex.muscles} · {ex.level}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
