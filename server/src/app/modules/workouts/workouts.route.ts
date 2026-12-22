import type { FastifyReply, FastifyRequest } from "fastify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { errorResponseSchema } from "../auth/auth.validation";
import { WorkoutsController } from "./workouts.controller";
import type { WorkoutsService } from "./workouts.service";
import {
  addSplitRoutineBodySchema,
  addSplitRoutineResponseSchema,
  createWorkoutExerciseBodySchema,
  createWorkoutLogBodySchema,
  deleteWorkoutResponseSchema,
  updateWorkoutLogBodySchema,
  workoutDailyResponseSchema,
  workoutExerciseResponseSchema,
  workoutExercisesListResponseSchema,
  workoutIdParamsSchema,
  workoutLogResponseSchema,
  workoutsQuerySchema,
} from "./workouts.validation";

export function createWorkoutsRoutes(
  workoutsService: WorkoutsService,
  authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>
): FastifyPluginAsyncZod {
  const controller = new WorkoutsController(workoutsService);

  return async (app) => {
    app.addHook("preHandler", authenticate);

    app.get(
      "/exercises",
      {
        schema: {
          tags: ["Workouts"],
          summary: "List user workout exercise presets across Chest Day, Leg Day, Full Body, etc.",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          response: {
            200: workoutExercisesListResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      controller.listExercises
    );

    app.post(
      "/exercises",
      {
        schema: {
          tags: ["Workouts"],
          summary: "Create or update a personalized workout exercise or custom split",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          body: createWorkoutExerciseBodySchema,
          response: {
            201: workoutExerciseResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      controller.upsertExercise
    );

    app.delete(
      "/exercises/:id",
      {
        schema: {
          tags: ["Workouts"],
          summary: "Delete a custom workout exercise preset",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          params: workoutIdParamsSchema,
          response: {
            200: deleteWorkoutResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
            404: errorResponseSchema,
          },
        },
      },
      controller.deleteExercise
    );

    app.get(
      "/logs",
      {
        schema: {
          tags: ["Workouts"],
          summary: "List daily workout checklist items with sets, reps, checkmarks, and calorie burn",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          querystring: workoutsQuerySchema,
          response: {
            200: workoutDailyResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      controller.listDailyWorkouts
    );

    app.post(
      "/logs",
      {
        schema: {
          tags: ["Workouts"],
          summary: "Add an exercise to a daily workout log",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          body: createWorkoutLogBodySchema,
          response: {
            201: workoutLogResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      controller.createWorkoutLog
    );

    app.post(
      "/logs/add-split",
      {
        schema: {
          tags: ["Workouts"],
          summary: "Add all exercises from a workout split (Chest Day, Leg Day, etc.) to a date",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          body: addSplitRoutineBodySchema,
          response: {
            201: addSplitRoutineResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
            404: errorResponseSchema,
          },
        },
      },
      controller.addSplitRoutineToDay
    );

    app.patch(
      "/logs/:id",
      {
        schema: {
          tags: ["Workouts"],
          summary: "Toggle checkmark completion or update sets/reps on a daily workout entry",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          params: workoutIdParamsSchema,
          body: updateWorkoutLogBodySchema,
          response: {
            200: workoutLogResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
            404: errorResponseSchema,
          },
        },
      },
      controller.updateWorkoutLog
    );

    app.delete(
      "/logs/:id",
      {
        schema: {
          tags: ["Workouts"],
          summary: "Remove an entry from a daily workout log",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          params: workoutIdParamsSchema,
          response: {
            200: deleteWorkoutResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
            404: errorResponseSchema,
          },
        },
      },
      controller.deleteWorkoutLog
    );
  };
}
