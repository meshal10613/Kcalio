import { baseApi } from "@/store/api/baseApi";
import type {
  AddSplitRoutineRequest,
  CatalogExercise,
  CreateWorkoutExerciseRequest,
  CreateWorkoutLogRequest,
  UpdateWorkoutLogRequest,
  WeeklyScheduleDay,
  WorkoutDailyResponse,
  WorkoutEnvironment,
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
    }),

    getWorkoutExercises: builder.query<{ exercises: WorkoutExercise[] }, void>({
      query: () => "/workouts/exercises",
      providesTags: ["WorkoutExercises"],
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
        if (body.completed === undefined) return;
        const state = getState();
        const cachedArgs = workoutsApi.util.selectCachedArgsForQuery(
          state,
          "getDailyWorkouts"
        );
        const patches = cachedArgs.map((arg) =>
          dispatch(
            workoutsApi.util.updateQueryData(
              "getDailyWorkouts",
              arg,
              (draft) => {
                const target = draft.logs.find((l) => l.id === id);
                if (!target || target.completed === body.completed) return;
                target.completed = Boolean(body.completed);
                target.completedAt = body.completed
                  ? new Date().toISOString()
                  : null;
                const delta = body.completed ? 1 : -1;
                draft.summary.completedCount = Math.max(
                  0,
                  draft.summary.completedCount + delta
                );
                draft.summary.totalBurnedKcal = Math.max(
                  0,
                  draft.summary.totalBurnedKcal + delta * target.caloriesBurned
                );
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
  useDeleteWorkoutLogMutation,
  useGetWeeklyScheduleQuery,
  useUpdateWeeklyScheduleMutation,
} = workoutsApi;
