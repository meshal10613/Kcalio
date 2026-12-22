import type { FastifyReply, FastifyRequest } from "fastify";
import type {
  AddSplitRoutineBody,
  CreateWorkoutExerciseBody,
  CreateWorkoutLogBody,
  UpdateWorkoutLogBody,
  WorkoutIdParams,
  WorkoutsQuery,
} from "./workouts.interface";
import type { WorkoutsService } from "./workouts.service";

export class WorkoutsController {
  constructor(private readonly workoutsService: WorkoutsService) {}

  listExercises = async (request: FastifyRequest, reply: FastifyReply) => {
    const exercises = await this.workoutsService.listExercises(
      request.authUser!.sub
    );
    return reply.code(200).send({ exercises });
  };

  upsertExercise = async (
    request: FastifyRequest<{ Body: CreateWorkoutExerciseBody }>,
    reply: FastifyReply
  ) => {
    const exercise = await this.workoutsService.upsertExercise(
      request.authUser!.sub,
      request.body
    );
    return reply.code(201).send({ exercise });
  };

  deleteExercise = async (
    request: FastifyRequest<{ Params: WorkoutIdParams }>,
    reply: FastifyReply
  ) => {
    const result = await this.workoutsService.deleteExercise(
      request.authUser!.sub,
      request.params.id
    );
    return reply.code(200).send(result);
  };

  listDailyWorkouts = async (
    request: FastifyRequest<{ Querystring: WorkoutsQuery }>,
    reply: FastifyReply
  ) => {
    const data = await this.workoutsService.listDailyWorkouts(
      request.authUser!.sub,
      request.query
    );
    return reply.code(200).send(data);
  };

  createWorkoutLog = async (
    request: FastifyRequest<{ Body: CreateWorkoutLogBody }>,
    reply: FastifyReply
  ) => {
    const log = await this.workoutsService.createWorkoutLog(
      request.authUser!.sub,
      request.body
    );
    return reply.code(201).send({ log });
  };

  addSplitRoutineToDay = async (
    request: FastifyRequest<{ Body: AddSplitRoutineBody }>,
    reply: FastifyReply
  ) => {
    const result = await this.workoutsService.addSplitRoutineToDay(
      request.authUser!.sub,
      request.body
    );
    return reply.code(201).send(result);
  };

  updateWorkoutLog = async (
    request: FastifyRequest<{
      Params: WorkoutIdParams;
      Body: UpdateWorkoutLogBody;
    }>,
    reply: FastifyReply
  ) => {
    const log = await this.workoutsService.updateWorkoutLog(
      request.authUser!.sub,
      request.params.id,
      request.body
    );
    return reply.code(200).send({ log });
  };

  deleteWorkoutLog = async (
    request: FastifyRequest<{ Params: WorkoutIdParams }>,
    reply: FastifyReply
  ) => {
    const result = await this.workoutsService.deleteWorkoutLog(
      request.authUser!.sub,
      request.params.id
    );
    return reply.code(200).send(result);
  };
}
