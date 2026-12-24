import type { FastifyReply, FastifyRequest } from "fastify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import type { Role } from "../../lib/nutrition";
import { errorResponseSchema } from "../auth/auth.validation";
import { WorkoutsController } from "./workouts.controller";
import type { WorkoutsService } from "./workouts.service";
import {
  addSplitRoutineBodySchema,
  addSplitRoutineResponseSchema,
  catalogExerciseResponseSchema,
  catalogExercisesListResponseSchema,
  catalogQuerySchema,
  createCatalogExerciseBodySchema,
  createWorkoutExerciseBodySchema,
  createWorkoutLogBodySchema,
  deleteWorkoutResponseSchema,
  reorderWorkoutLogsBodySchema,
  reorderWorkoutLogsResponseSchema,
  syncGithubExercisesResponseSchema,
  updateCatalogExerciseBodySchema,
  updateWeeklyScheduleBodySchema,
  updateWorkoutLogBodySchema,
  weeklyScheduleResponseSchema,
  workoutDailyResponseSchema,
  workoutExerciseResponseSchema,
  workoutExercisesListResponseSchema,
  workoutIdParamsSchema,
  workoutLogResponseSchema,
  workoutsQuerySchema,
} from "./workouts.validation";

type AuthHook = (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
type RequireRoleFn = (...allowedRoles: Role[]) => AuthHook;

export function createWorkoutsRoutes(
  workoutsService: WorkoutsService,
  authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>,
  requireRole: RequireRoleFn
): FastifyPluginAsyncZod {
  const controller = new WorkoutsController(workoutsService);
  const requireUser = requireRole("USER");
  const requireAdmin = requireRole("ADMIN");

  return async (app) => {
    app.addHook("preHandler", authenticate);

    app.get(
      "/catalog",
      {
        schema: {
          tags: ["Workouts"],
          summary: "List shared HOME & GYM exercise catalog",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          querystring: catalogQuerySchema,
          response: {
            200: catalogExercisesListResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const exercises = await workoutsService.listCatalogExercises(
          request.query
        );
        return reply.code(200).send({ exercises });
      }
    );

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
        preHandler: requireAdmin,
        schema: {
          tags: ["Workouts"],
          summary: "Admin: create or update a workout exercise preset",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          body: createWorkoutExerciseBodySchema,
          response: {
            201: workoutExerciseResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
          },
        },
      },
      controller.upsertExercise
    );

    app.delete(
      "/exercises/:id",
      {
        preHandler: requireAdmin,
        schema: {
          tags: ["Workouts"],
          summary: "Admin: delete a workout exercise preset",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          params: workoutIdParamsSchema,
          response: {
            200: deleteWorkoutResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
            404: errorResponseSchema,
          },
        },
      },
      controller.deleteExercise
    );

    app.get(
      "/schedule",
      {
        preHandler: requireUser,
        schema: {
          tags: ["Workouts"],
          summary: "Get user's 7-day weekly workout schedule",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          response: {
            200: weeklyScheduleResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const result = await workoutsService.getWeeklySchedule(
          request.authUser!.sub
        );
        return reply.code(200).send(result);
      }
    );

    app.put(
      "/schedule",
      {
        preHandler: requireUser,
        schema: {
          tags: ["Workouts"],
          summary: "Update user's 7-day weekly workout schedule",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          body: updateWeeklyScheduleBodySchema,
          response: {
            200: weeklyScheduleResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const result = await workoutsService.updateWeeklySchedule(
          request.authUser!.sub,
          request.body.days
        );
        return reply.code(200).send(result);
      }
    );

    app.get(
      "/logs",
      {
        preHandler: requireUser,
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
        preHandler: requireUser,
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
        preHandler: requireUser,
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
      "/logs/reorder",
      {
        preHandler: requireUser,
        schema: {
          tags: ["Workouts"],
          summary: "Reorder daily workout logs",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          body: reorderWorkoutLogsBodySchema,
          response: {
            200: reorderWorkoutLogsResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const result = await workoutsService.reorderWorkoutLogs(
          request.authUser!.sub,
          request.body.date,
          request.body.orderedIds
        );
        return reply.code(200).send(result);
      }
    );

    app.patch(
      "/logs/:id",
      {
        preHandler: requireUser,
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
        preHandler: requireUser,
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

export function createAdminExercisesRoutes(
  workoutsService: WorkoutsService,
  authenticate: AuthHook,
  requireRole: RequireRoleFn
): FastifyPluginAsyncZod {
  const requireAdmin = requireRole("ADMIN");

  return async (app) => {
    app.addHook("preHandler", authenticate);
    app.addHook("preHandler", requireAdmin);

    app.get(
      "/",
      {
        schema: {
          tags: ["Admin Exercises"],
          summary: "List shared exercise catalog for administrators",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          querystring: catalogQuerySchema,
          response: {
            200: catalogExercisesListResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const exercises = await workoutsService.listCatalogExercises(
          request.query,
          true
        );
        return reply.code(200).send({ exercises });
      }
    );

    app.post(
      "/",
      {
        schema: {
          tags: ["Admin Exercises"],
          summary: "Create a shared exercise in the catalog",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          body: createCatalogExerciseBodySchema,
          response: {
            201: catalogExerciseResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
            409: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const exercise = await workoutsService.createCatalogExercise(
          request.body
        );
        return reply.code(201).send({ exercise });
      }
    );

    app.patch(
      "/:id",
      {
        schema: {
          tags: ["Admin Exercises"],
          summary: "Update a shared exercise in the catalog",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          params: workoutIdParamsSchema,
          body: updateCatalogExerciseBodySchema,
          response: {
            200: catalogExerciseResponseSchema,
            400: errorResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
            404: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const exercise = await workoutsService.updateCatalogExercise(
          request.params.id,
          request.body
        );
        return reply.code(200).send({ exercise });
      }
    );

    app.delete(
      "/:id",
      {
        schema: {
          tags: ["Admin Exercises"],
          summary: "Archive a shared exercise in the catalog",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          params: workoutIdParamsSchema,
          response: {
            200: deleteWorkoutResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
            404: errorResponseSchema,
          },
        },
      },
      async (request, reply) => {
        const result = await workoutsService.archiveCatalogExercise(
          request.params.id
        );
        return reply.code(200).send(result);
      }
    );

    app.post(
      "/sync-github",
      {
        preHandler: requireAdmin,
        schema: {
          tags: ["Admin Exercises"],
          summary: "Sync all exercises from configured GitHub repository",
          security: [{ cookieAuth: [] }, { bearerAuth: [] }],
          response: {
            200: syncGithubExercisesResponseSchema,
            401: errorResponseSchema,
            403: errorResponseSchema,
          },
        },
      },
      async (_request, reply) => {
        const result = await workoutsService.syncGithubExercises();
        return reply.code(200).send(result);
      }
    );
  };
}
