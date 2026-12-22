import { cacheKeys, type CacheService } from "../../lib/cache";
import { NotFoundError } from "../../lib/errors";
import {
  calculateWorkoutCalories,
  dayRangeFromKey,
  getTodayDateKey,
  parseCalendarDate,
  toDateKey,
  type WorkoutSplit,
} from "../../lib/nutrition";
import type { PrismaClient } from "../../generated/prisma/client";
import {
  DEFAULT_STARTER_EXERCISES,
  WORKOUT_CACHE_TTL_SECONDS,
  WORKOUT_MESSAGES,
} from "./workouts.constant";
import type {
  AddSplitRoutineBody,
  CreateWorkoutExerciseBody,
  CreateWorkoutLogBody,
  DeleteWorkoutResult,
  UpdateWorkoutLogBody,
  WorkoutDailyResponse,
  WorkoutExerciseDTO,
  WorkoutLogDTO,
  WorkoutsQuery,
} from "./workouts.interface";

function toExerciseDTO(row: {
  id: string;
  userId: string;
  name: string;
  split: string;
  customSplitName: string | null;
  targetMuscle: string;
  defaultSets: number;
  defaultReps: number;
  kcalPerSet: number;
  animationKey: string;
  createdAt: Date;
}): WorkoutExerciseDTO {
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    split: row.split as WorkoutSplit,
    customSplitName: row.customSplitName,
    targetMuscle: row.targetMuscle,
    defaultSets: row.defaultSets,
    defaultReps: row.defaultReps,
    kcalPerSet: row.kcalPerSet,
    animationKey: row.animationKey,
    createdAt: row.createdAt.toISOString(),
  };
}

function toWorkoutLogDTO(row: {
  id: string;
  userId: string;
  date: Date;
  split: string;
  customSplitName: string | null;
  exerciseName: string;
  targetMuscle: string;
  sets: number;
  reps: number;
  kcalPerSet: number;
  caloriesBurned: number;
  completed: boolean;
  completedAt: Date | null;
  animationKey: string;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}): WorkoutLogDTO {
  return {
    id: row.id,
    userId: row.userId,
    date: toDateKey(row.date),
    split: row.split as WorkoutSplit,
    customSplitName: row.customSplitName,
    exerciseName: row.exerciseName,
    targetMuscle: row.targetMuscle,
    sets: row.sets,
    reps: row.reps,
    kcalPerSet: row.kcalPerSet,
    caloriesBurned: row.caloriesBurned,
    completed: row.completed,
    completedAt: row.completedAt?.toISOString() ?? null,
    animationKey: row.animationKey,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export class WorkoutsService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly cache: CacheService
  ) {}

  async listExercises(userId: string): Promise<WorkoutExerciseDTO[]> {
    const cacheKey = cacheKeys.workoutsLibrary(userId);
    const cached = await this.cache.get<WorkoutExerciseDTO[]>(cacheKey);
    if (cached) {
      return cached;
    }

    let rows = await this.prisma.workoutExercise.findMany({
      where: { userId },
      orderBy: [{ split: "asc" }, { name: "asc" }],
    });

    if (rows.length === 0) {
      await this.prisma.workoutExercise.createMany({
        data: DEFAULT_STARTER_EXERCISES.map((ex) => ({
          userId,
          ...ex,
        })),
        skipDuplicates: true,
      });

      rows = await this.prisma.workoutExercise.findMany({
        where: { userId },
        orderBy: [{ split: "asc" }, { name: "asc" }],
      });
    }

    const dtos = rows.map(toExerciseDTO);
    await this.cache.set(cacheKey, dtos, WORKOUT_CACHE_TTL_SECONDS);
    return dtos;
  }

  async upsertExercise(
    userId: string,
    body: CreateWorkoutExerciseBody
  ): Promise<WorkoutExerciseDTO> {
    const customSplit = body.customSplitName?.trim() || null;

    const exercise = await this.prisma.workoutExercise.upsert({
      where: {
        userId_name: {
          userId,
          name: body.name,
        },
      },
      update: {
        split: body.split,
        customSplitName: customSplit,
        targetMuscle: body.targetMuscle,
        defaultSets: body.defaultSets,
        defaultReps: body.defaultReps,
        kcalPerSet: body.kcalPerSet,
        animationKey: body.animationKey,
      },
      create: {
        userId,
        name: body.name,
        split: body.split,
        customSplitName: customSplit,
        targetMuscle: body.targetMuscle,
        defaultSets: body.defaultSets,
        defaultReps: body.defaultReps,
        kcalPerSet: body.kcalPerSet,
        animationKey: body.animationKey,
      },
    });

    await this.cache.del(cacheKeys.workoutsLibrary(userId));
    return toExerciseDTO(exercise);
  }

  async deleteExercise(
    userId: string,
    id: string
  ): Promise<DeleteWorkoutResult> {
    const existing = await this.prisma.workoutExercise.findFirst({
      where: { id, userId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundError(WORKOUT_MESSAGES.EXERCISE_NOT_FOUND);
    }

    await this.prisma.workoutExercise.delete({ where: { id: existing.id } });
    await this.cache.del(cacheKeys.workoutsLibrary(userId));
    return { deleted: true, id: existing.id };
  }

  async listDailyWorkouts(
    userId: string,
    query: WorkoutsQuery
  ): Promise<WorkoutDailyResponse> {
    const dateKey = query.date || getTodayDateKey();
    const { start, end } = dayRangeFromKey(dateKey);

    const rows = await this.prisma.dailyWorkoutLog.findMany({
      where: {
        userId,
        date: { gte: start, lte: end },
      },
      orderBy: [{ completed: "asc" }, { createdAt: "asc" }],
    });

    const logs = rows.map(toWorkoutLogDTO);
    let totalPlannedKcal = 0;
    let totalBurnedKcal = 0;
    let completedCount = 0;

    for (const log of logs) {
      totalPlannedKcal += log.caloriesBurned;
      if (log.completed) {
        totalBurnedKcal += log.caloriesBurned;
        completedCount += 1;
      }
    }

    return {
      date: dateKey,
      logs,
      summary: {
        totalPlannedKcal,
        totalBurnedKcal,
        completedCount,
        totalCount: logs.length,
      },
    };
  }

  async createWorkoutLog(
    userId: string,
    body: CreateWorkoutLogBody
  ): Promise<WorkoutLogDTO> {
    const caloriesBurned = calculateWorkoutCalories(
      body.sets,
      body.reps,
      body.kcalPerSet
    );
    const completed = Boolean(body.completed);

    const log = await this.prisma.dailyWorkoutLog.create({
      data: {
        userId,
        date: parseCalendarDate(body.date),
        split: body.split,
        customSplitName: body.customSplitName?.trim() || null,
        exerciseName: body.exerciseName,
        targetMuscle: body.targetMuscle,
        sets: body.sets,
        reps: body.reps,
        kcalPerSet: body.kcalPerSet,
        caloriesBurned,
        completed,
        completedAt: completed ? new Date() : null,
        animationKey: body.animationKey,
        notes: body.notes?.trim() || null,
      },
    });

    await this.cache.delByPrefix(cacheKeys.dashboardStatsPrefix(userId));
    return toWorkoutLogDTO(log);
  }

  async addSplitRoutineToDay(
    userId: string,
    body: AddSplitRoutineBody
  ): Promise<{ addedCount: number; logs: WorkoutLogDTO[] }> {
    const exercises = await this.listExercises(userId);
    const customLabel = body.customSplitName?.trim().toLowerCase();

    const matching = exercises.filter((ex) => {
      if (body.split === "CUSTOM" && customLabel) {
        return (
          ex.split === "CUSTOM" &&
          (ex.customSplitName ?? "").toLowerCase() === customLabel
        );
      }
      return ex.split === body.split;
    });

    if (matching.length === 0) {
      throw new NotFoundError(WORKOUT_MESSAGES.SPLIT_EMPTY);
    }

    const dateUtc = parseCalendarDate(body.date);
    const createdLogs = await Promise.all(
      matching.map((ex) =>
        this.prisma.dailyWorkoutLog.create({
          data: {
            userId,
            date: dateUtc,
            split: ex.split,
            customSplitName: ex.customSplitName,
            exerciseName: ex.name,
            targetMuscle: ex.targetMuscle,
            sets: ex.defaultSets,
            reps: ex.defaultReps,
            kcalPerSet: ex.kcalPerSet,
            caloriesBurned: calculateWorkoutCalories(
              ex.defaultSets,
              ex.defaultReps,
              ex.kcalPerSet
            ),
            completed: false,
            completedAt: null,
            animationKey: ex.animationKey,
          },
        })
      )
    );

    await this.cache.delByPrefix(cacheKeys.dashboardStatsPrefix(userId));
    return {
      addedCount: createdLogs.length,
      logs: createdLogs.map(toWorkoutLogDTO),
    };
  }

  async updateWorkoutLog(
    userId: string,
    id: string,
    updates: UpdateWorkoutLogBody
  ): Promise<WorkoutLogDTO> {
    const existing = await this.prisma.dailyWorkoutLog.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      throw new NotFoundError(WORKOUT_MESSAGES.LOG_NOT_FOUND);
    }

    const nextSets = updates.sets ?? existing.sets;
    const nextReps = updates.reps ?? existing.reps;
    const nextKcalPerSet = updates.kcalPerSet ?? existing.kcalPerSet;
    const nextCaloriesBurned = calculateWorkoutCalories(
      nextSets,
      nextReps,
      nextKcalPerSet
    );
    const nextCompleted =
      updates.completed !== undefined ? updates.completed : existing.completed;

    const updated = await this.prisma.dailyWorkoutLog.update({
      where: { id: existing.id },
      data: {
        split: updates.split ?? existing.split,
        customSplitName:
          updates.customSplitName !== undefined
            ? updates.customSplitName || null
            : existing.customSplitName,
        sets: nextSets,
        reps: nextReps,
        kcalPerSet: nextKcalPerSet,
        caloriesBurned: nextCaloriesBurned,
        completed: nextCompleted,
        completedAt:
          updates.completed !== undefined
            ? nextCompleted
              ? new Date()
              : null
            : existing.completedAt,
        notes:
          updates.notes !== undefined
            ? updates.notes || null
            : existing.notes,
      },
    });

    await this.cache.delByPrefix(cacheKeys.dashboardStatsPrefix(userId));
    return toWorkoutLogDTO(updated);
  }

  async deleteWorkoutLog(
    userId: string,
    id: string
  ): Promise<DeleteWorkoutResult> {
    const existing = await this.prisma.dailyWorkoutLog.findFirst({
      where: { id, userId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundError(WORKOUT_MESSAGES.LOG_NOT_FOUND);
    }

    await this.prisma.dailyWorkoutLog.delete({ where: { id: existing.id } });
    await this.cache.delByPrefix(cacheKeys.dashboardStatsPrefix(userId));
    return { deleted: true, id: existing.id };
  }
}
