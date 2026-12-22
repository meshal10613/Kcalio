import { baseApi } from "@/store/api/baseApi";
import type {
  AddSplitRoutineRequest,
  CreateWorkoutExerciseRequest,
  CreateWorkoutLogRequest,
  UpdateWorkoutLogRequest,
  WorkoutDailyResponse,
  WorkoutExercise,
  WorkoutLog,
} from "@/types/workout";

export const workoutsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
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
      invalidatesTags: ["WorkoutLogs", "DashboardStats"],
    }),
    addSplitRoutineToDay: builder.mutation<
      { addedCount: number; logs: WorkoutLog[] },
      AddSplitRoutineRequest
    >({
      query: (body) => ({
        url: "/workouts/logs/add-split",
        method: "POST",
        body,
      }),
      invalidatesTags: ["WorkoutLogs", "DashboardStats"],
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
      invalidatesTags: ["WorkoutLogs", "DashboardStats"],
    }),
    deleteWorkoutLog: builder.mutation<{ deleted: boolean; id: string }, string>({
      query: (id) => ({
        url: `/workouts/logs/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["WorkoutLogs", "DashboardStats"],
    }),
  }),
});

export const {
  useGetWorkoutExercisesQuery,
  useCreateWorkoutExerciseMutation,
  useDeleteWorkoutExerciseMutation,
  useGetDailyWorkoutsQuery,
  useCreateWorkoutLogMutation,
  useAddSplitRoutineToDayMutation,
  useUpdateWorkoutLogMutation,
  useDeleteWorkoutLogMutation,
} = workoutsApi;
