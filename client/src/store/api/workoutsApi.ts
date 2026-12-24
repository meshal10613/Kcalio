import { baseApi } from "@/store/api/baseApi";
import {
  WorkoutAnimationKey,
  WorkoutMeasureType,
  type WorkoutEnvironment,
} from "@/types/enum";
import type {
  AddSplitRoutineRequest,
  CatalogExercise,
  CreateWorkoutExerciseRequest,
  CreateWorkoutLogRequest,
  ReorderWorkoutLogsRequest,
  UpdateWorkoutLogRequest,
  WeeklyScheduleDay,
  WorkoutDailyResponse,
  WorkoutExercise,
  WorkoutLog,
} from "@/types/workout";

export const workoutsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCatalogExercises: builder.query<
      { exercises: CatalogExercise[] },
      { environment?: WorkoutEnvironment; split?: string; search?: string } | void
    >({
      query: (params) => {
        const qs = new URLSearchParams();
        if (params?.environment) qs.set("environment", params.environment);
        if (params?.split) qs.set("split", params.split);
        if (params?.search) qs.set("search", params.search);
        const str = qs.toString();
        return `/workouts/catalog${str ? `?${str}` : ""}`;
      },
      providesTags: ["WorkoutExercises"],
      keepUnusedDataFor: 300,
    }),

    getWorkoutExercises: builder.query<{ exercises: WorkoutExercise[] }, void>({
      query: () => "/workouts/exercises",
      providesTags: ["WorkoutExercises"],
      keepUnusedDataFor: 300,
    }),
    createWorkoutExercise: builder.mutation<
      { exercise: WorkoutExercise },
      CreateWorkoutExerciseRequest
    >({
      query: (body) => ({
        url: "/workouts/exercises",
        method: "POST",
        body,
      }),
      invalidatesTags: ["WorkoutExercises"],
    }),
    deleteWorkoutExercise: builder.mutation<
      { deleted: boolean; id: string },
      string
    >({
      query: (id) => ({
        url: `/workouts/exercises/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["WorkoutExercises"],
    }),
    getDailyWorkouts: builder.query<
      WorkoutDailyResponse,
      { date?: string } | void
    >({
      query: (params) => {
        const search = new URLSearchParams();
        if (params?.date) search.set("date", params.date);
        const qs = search.toString();
        return qs ? `/workouts/logs?${qs}` : "/workouts/logs";
      },
      providesTags: ["WorkoutLogs"],
    }),
    createWorkoutLog: builder.mutation<
      { log: WorkoutLog },
      CreateWorkoutLogRequest
    >({
      query: (body) => ({
        url: "/workouts/logs",
        method: "POST",
        body,
      }),
      async onQueryStarted(body, { dispatch, getState, queryFulfilled }) {
        const state = getState();
        const cachedArgs = workoutsApi.util.selectCachedArgsForQuery(
          state,
          "getDailyWorkouts"
        );
        const tempId = `temp-${Date.now()}`;
        const optimisticLog: WorkoutLog = {
          id: tempId,
          userId: "",
          date: body.date,
          split: body.split,
          customSplitName: body.customSplitName ?? null,
          exerciseName: body.exerciseName ?? "Exercise",
          targetMuscle: body.targetMuscle,
          sets: body.sets,
          reps: body.reps,
          measureType: body.measureType ?? WorkoutMeasureType.REPS,
          durationSeconds: body.durationSeconds ?? null,
          kcalPerSet: body.kcalPerSet,
          caloriesBurned: Math.round(body.sets * body.kcalPerSet),
          completed: Boolean(body.completed),
          completedSetIndices: body.completed
            ? Array.from({ length: body.sets }, (_, i) => i)
            : [],
          completedAt: body.completed ? new Date().toISOString() : null,
          sortOrder: 999,
          animationKey: body.animationKey ?? WorkoutAnimationKey.FULL_BODY,
          notes: body.notes ?? null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        const patches = cachedArgs
          .filter((arg) => !arg?.date || arg.date === body.date)
          .map((arg) =>
            dispatch(
              workoutsApi.util.updateQueryData("getDailyWorkouts", arg, (draft) => {
                draft.logs.push(optimisticLog);
                draft.summary.totalCount = draft.logs.length;
                draft.summary.totalPlannedKcal += optimisticLog.caloriesBurned;
              })
            )
          );

        try {
          const { data } = await queryFulfilled;
          for (const arg of cachedArgs) {
            dispatch(
              workoutsApi.util.updateQueryData("getDailyWorkouts", arg, (draft) => {
                const idx = draft.logs.findIndex((l) => l.id === tempId);
                if (idx !== -1) {
                  draft.logs[idx] = data.log;
                }
              })
            );
          }
        } catch {
          for (const patch of patches) {
            patch.undo();
          }
        }
      },
      invalidatesTags: ["WorkoutLogs", "DashboardStats", "UserProfile"],
    }),
    addSplitRoutineToDay: builder.mutation<
      { addedCount: number; skippedCount: number; logs: WorkoutLog[] },
      AddSplitRoutineRequest
    >({
      query: (body) => ({
        url: "/workouts/logs/add-split",
        method: "POST",
        body,
      }),
      invalidatesTags: ["WorkoutLogs", "DashboardStats", "UserProfile"],
    }),
    updateWorkoutLog: builder.mutation<
      { log: WorkoutLog },
      { id: string; body: UpdateWorkoutLogRequest }
    >({
      query: ({ id, body }) => ({
        url: `/workouts/logs/${id}`,
        method: "PATCH",
        body,
      }),
      async onQueryStarted({ id, body }, { dispatch, getState, queryFulfilled }) {
        if (body.completed === undefined && body.completedSetIndices === undefined) {
          return;
        }
        const state = getState();
        const cachedArgs = workoutsApi.util.selectCachedArgsForQuery(
          state,
          "getDailyWorkouts"
        );
        const earnedFor = (log: WorkoutLog) => {
          const sets = Math.max(1, log.sets || 1);
          const indices = Array.isArray(log.completedSetIndices)
            ? log.completedSetIndices
            : log.completed
              ? Array.from({ length: sets }, (_, i) => i)
              : [];
          if (indices.length === 0) return 0;
          if (indices.length >= sets) return log.caloriesBurned;
          return Math.round((log.caloriesBurned * indices.length) / sets);
        };
        const patches = cachedArgs.map((arg) =>
          dispatch(
            workoutsApi.util.updateQueryData(
              "getDailyWorkouts",
              arg,
              (draft) => {
                const target = draft.logs.find((l) => l.id === id);
                if (!target) return;
                const sets = Math.max(1, target.sets || 1);
                const prevEarned = earnedFor(target);
                const prevCompleted = target.completed;

                if (body.completedSetIndices !== undefined) {
                  const uniqueSorted = Array.from(
                    new Set(
                      body.completedSetIndices.filter(
                        (idx) => Number.isInteger(idx) && idx >= 0 && idx < sets
                      )
                    )
                  ).sort((a, b) => a - b);
                  target.completedSetIndices = uniqueSorted;
                  target.completed = uniqueSorted.length >= sets;
                  target.completedAt = target.completed
                    ? target.completedAt ?? new Date().toISOString()
                    : null;
                } else if (body.completed !== undefined) {
                  target.completed = Boolean(body.completed);
                  target.completedSetIndices = body.completed
                    ? Array.from({ length: sets }, (_, i) => i)
                    : [];
                  target.completedAt = body.completed
                    ? new Date().toISOString()
                    : null;
                }

                const nextEarned = earnedFor(target);
                draft.summary.totalBurnedKcal = Math.max(
                  0,
                  draft.summary.totalBurnedKcal - prevEarned + nextEarned
                );
                if (prevCompleted !== target.completed) {
                  draft.summary.completedCount = Math.max(
                    0,
                    draft.summary.completedCount + (target.completed ? 1 : -1)
                  );
                }
              }
            )
          )
        );
        try {
          await queryFulfilled;
        } catch {
          for (const patch of patches) {
            patch.undo();
          }
        }
      },
      invalidatesTags: ["WorkoutLogs", "DashboardStats", "UserProfile"],
    }),
    reorderWorkoutLogs: builder.mutation<
      { logs: WorkoutLog[] },
      ReorderWorkoutLogsRequest
    >({
      query: (body) => ({
        url: "/workouts/logs/reorder",
        method: "PATCH",
        body,
      }),
      async onQueryStarted({ date, orderedIds }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          workoutsApi.util.updateQueryData(
            "getDailyWorkouts",
            { date },
            (draft) => {
              const orderMap = new Map(
                orderedIds.map((logId, index) => [logId, index])
              );
              draft.logs.sort(
                (a, b) =>
                  (orderMap.get(a.id) ?? Number.MAX_SAFE_INTEGER) -
                  (orderMap.get(b.id) ?? Number.MAX_SAFE_INTEGER)
              );
              draft.logs.forEach((l, idx) => {
                l.sortOrder = idx;
              });
            }
          )
        );
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
      invalidatesTags: ["WorkoutLogs"],
    }),
    syncGithubExercises: builder.mutation<{ syncedCount: number }, void>({
      query: () => ({
        url: "/admin/exercises/sync-github",
        method: "POST",
      }),
      invalidatesTags: ["WorkoutExercises"],
    }),
    deleteWorkoutLog: builder.mutation<{ deleted: boolean; id: string }, string>({
      query: (id) => ({
        url: `/workouts/logs/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["WorkoutLogs", "DashboardStats", "UserProfile"],
    }),
    getWeeklySchedule: builder.query<{ days: WeeklyScheduleDay[] }, void>({
      query: () => "/workouts/schedule",
      providesTags: ["WeeklySchedule"],
    }),
    updateWeeklySchedule: builder.mutation<
      { days: WeeklyScheduleDay[] },
      { days: WeeklyScheduleDay[] }
    >({
      query: (body) => ({
        url: "/workouts/schedule",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["WeeklySchedule"],
    }),
  }),
});

export const {
  useGetCatalogExercisesQuery,
  useGetWorkoutExercisesQuery,
  useCreateWorkoutExerciseMutation,
  useDeleteWorkoutExerciseMutation,
  useGetDailyWorkoutsQuery,
  useCreateWorkoutLogMutation,
  useAddSplitRoutineToDayMutation,
  useUpdateWorkoutLogMutation,
  useReorderWorkoutLogsMutation,
  useSyncGithubExercisesMutation,
  useDeleteWorkoutLogMutation,
  useGetWeeklyScheduleQuery,
  useUpdateWeeklyScheduleMutation,
} = workoutsApi;
