"use client";

import { useState } from "react";
import { Dumbbell, Loader2, RefreshCw } from "lucide-react";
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
import { WORKOUT_SPLIT_META } from "@/lib/utils";
import {
  useGetCatalogExercisesQuery,
  useSyncGithubExercisesMutation,
} from "@/store/api/workoutsApi";
import { WorkoutEnvironment } from "@/types/enum";

export function AdminExercisesView() {
  const [envFilter, setEnvFilter] = useState<WorkoutEnvironment>(
    WorkoutEnvironment.HOME
  );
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            Administrator Controls
          </p>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
            <Dumbbell className="size-6 text-primary" aria-hidden="true" />
            Workout Catalog (GitHub Linked)
          </h1>
          <p className="text-sm text-muted-foreground">
            All Home &amp; Gym exercises stream directly from the configured GitHub repository.
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          disabled={isSyncing}
          onClick={() => void handleSync()}
          className="gap-1.5 rounded-full"
        >
          {isSyncing ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="size-4" aria-hidden="true" />
          )}
          {isSyncing ? "Syncing..." : "Sync from GitHub"}
        </Button>
      </div>

      <Card className="rounded-3xl border-border/70 bg-card shadow-xs">
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">
              Catalog Exercises ({exercises.length})
            </CardTitle>
            <CardDescription>
              Filter by Home or Gym environment
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Tabs
              value={envFilter}
              onValueChange={(v) => setEnvFilter(v as WorkoutEnvironment)}
            >
              <TabsList>
                <TabsTrigger value={WorkoutEnvironment.HOME}>Home</TabsTrigger>
                <TabsTrigger value={WorkoutEnvironment.GYM}>Gym</TabsTrigger>
              </TabsList>
            </Tabs>
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search exercises..."
              className="h-8 w-52 text-xs"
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
            <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No exercises found. Click &ldquo;Sync from GitHub&rdquo; to populate.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {exercises.map((ex) => {
                const splitMeta = WORKOUT_SPLIT_META[ex.split];
                return (
                  <div
                    key={ex.id}
                    className="rounded-2xl border border-border/70 bg-muted/20 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        variant="outline"
                        className={splitMeta.badgeClass}
                      >
                        {splitMeta.shortLabel}
                      </Badge>
                      <Badge variant="secondary" className="text-[10px]">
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
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
