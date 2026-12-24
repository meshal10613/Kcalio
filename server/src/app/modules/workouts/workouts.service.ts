import {
  CACHE_TTL,
  bumpCacheVersion,
  cacheKeys,
  getCacheVersion,
  type CacheService,
} from "../../lib/cache";
import { NotFoundError } from "../../lib/errors";
import { fetchWorkoutCatalogFromGithub } from "../../lib/workout-github";
import {
  DEFAULT_TIMEZONE,
  WorkoutEnvironment,
  WorkoutMeasureType,
  WorkoutSplit,
  calculateWorkoutCalories,
  dayRangeFromKey,
  getTodayDateKey,
  parseCalendarDate,
  toDateKey,
} from "../../lib/nutrition";
import type { PrismaClient } from "../../../generated/prisma/client";
import { awardEligibleBadges } from "../streaks/streaks.service";
import {
  DEFAULT_STARTER_EXERCISES,
  WORKOUT_CACHE_TTL_SECONDS,
  WORKOUT_MESSAGES,
} from "./workouts.constant";
import type {
  AddSplitRoutineBody,
  CatalogExerciseDTO,
  CatalogQuery,
  CreateCatalogExerciseBody,
  CreateWorkoutExerciseBody,
  CreateWorkoutLogBody,
  DeleteWorkoutResult,
  UpdateCatalogExerciseBody,
  UpdateWorkoutLogBody,
  WorkoutDailyResponse,
  WorkoutExerciseDTO,
  WorkoutLogDTO,
  WorkoutsQuery,
} from "./workouts.interface";

function toCatalogExerciseDTO(row: {
  id: string;
  slug: string;
  name: string;
  environment: string;
  split: string;
  muscles: string;
  equipment: string;
  level: string;
  measureType: string;
  defaultSets: number;
  defaultReps: number;
  defaultDurationSeconds: number | null;
  kcalPerSet: number;
  cues: string[];
  animationKey: string;
  videoPath: string | null;
  posterPath: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}): CatalogExerciseDTO {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    environment:
      (row.environment as WorkoutEnvironment) ?? WorkoutEnvironment.HOME,
    split: row.split as WorkoutSplit,
    muscles: row.muscles,
    equipment: row.equipment,
    level: row.level,
    measureType:
      (row.measureType as WorkoutMeasureType) ?? WorkoutMeasureType.REPS,
    defaultSets: row.defaultSets,
    defaultReps: row.defaultReps,
    defaultDurationSeconds: row.defaultDurationSeconds,
    kcalPerSet: row.kcalPerSet,
    cues: row.cues ?? [],
    animationKey: row.animationKey,
    videoPath: row.videoPath,
    posterPath: row.posterPath,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toExerciseDTO(row: {
  id: string;
  userId: string;
  name: string;
  environment?: string | null;
  split: string;
  customSplitName: string | null;
  targetMuscle: string;
  defaultSets: number;
  defaultReps: number;
  measureType?: string;
  defaultDurationSeconds?: number | null;
  kcalPerSet: number;
  animationKey: string;
  videoPath?: string | null;
  posterPath?: string | null;
  createdAt: Date;
}): WorkoutExerciseDTO {
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    environment:
      (row.environment as WorkoutEnvironment) ?? WorkoutEnvironment.HOME,
    split: row.split as WorkoutSplit,
    customSplitName: row.customSplitName,
    targetMuscle: row.targetMuscle,
    defaultSets: row.defaultSets,
    defaultReps: row.defaultReps,
    measureType:
      (row.measureType as WorkoutMeasureType) ?? WorkoutMeasureType.REPS,
    defaultDurationSeconds: row.defaultDurationSeconds ?? null,
    kcalPerSet: row.kcalPerSet,
    animationKey: row.animationKey,
    videoPath: row.videoPath ?? null,
    posterPath: row.posterPath ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

function computeEarnedWorkoutBurn(log: {
  sets: number;
  caloriesBurned: number;
  completed: boolean;
  completedSetIndices?: number[] | null;
}): number {
  const indicesCount = log.completedSetIndices?.length ?? 0;
  if (indicesCount > 0 && log.sets > 0) {
    return Math.round(
      log.caloriesBurned * (Math.min(indicesCount, log.sets) / log.sets)
    );
  }
  return log.completed ? Math.round(log.caloriesBurned) : 0;
}

function toWorkoutLogDTO(row: {
  id: string;
  userId: string;
  exerciseId?: string | null;
  date: Date;
  environment?: string;
  split: string;
  customSplitName: string | null;
  exerciseName: string;
  targetMuscle: string;
  sets: number;
  reps: number;
  measureType?: string;
  durationSeconds?: number | null;
  kcalPerSet: number;
  caloriesBurned: number;
  completed: boolean;
  completedSetIndices?: number[] | null;
  completedAt: Date | null;
  sortOrder?: number | null;
  animationKey: string;
  videoPath?: string | null;
  posterPath?: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}): WorkoutLogDTO {
  return {
    id: row.id,
    userId: row.userId,
    exerciseId: row.exerciseId ?? null,
    date: toDateKey(row.date),
    environment:
      (row.environment as WorkoutEnvironment) ?? WorkoutEnvironment.HOME,
    split: row.split as WorkoutSplit,
    customSplitName: row.customSplitName,
    exerciseName: row.exerciseName,
    targetMuscle: row.targetMuscle,
    sets: row.sets,
    reps: row.reps,
    measureType:
      (row.measureType as WorkoutMeasureType) ?? WorkoutMeasureType.REPS,
    durationSeconds: row.durationSeconds ?? null,
    kcalPerSet: row.kcalPerSet,
    caloriesBurned: row.caloriesBurned,
    completed: row.completed,
    completedSetIndices:
      row.completedSetIndices && row.completedSetIndices.length > 0
        ? row.completedSetIndices
        : row.completed
          ? Array.from({ length: row.sets }, (_, i) => i)
          : [],
    completedAt: row.completedAt?.toISOString() ?? null,
    sortOrder: row.sortOrder ?? 0,
    animationKey: row.animationKey,
    videoPath: row.videoPath ?? null,
    posterPath: row.posterPath ?? null,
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

  async listCatalogExercises(
    query: CatalogQuery,
    includeInactive = false
  ): Promise<{ exercises: CatalogExerciseDTO[]; nextCursor: string | null }> {
    const search = query.search?.trim();
    const showArchived = includeInactive && query.includeArchived === "true";
    const limit = Math.min(100, Math.max(1, query.limit ?? 60));

    const version = await getCacheVersion(
      this.cache,
      cacheKeys.exercisesCatalogVersion()
    );
    const queryKey = JSON.stringify({
      env: query.environment ?? "",
      split: query.split ?? "",
      search: search?.toLowerCase() ?? "",
      cursor: query.cursor ?? "",
      limit,
      showArchived,
    });
    const cacheKey = cacheKeys.exercisesCatalog(queryKey, version);
    const cached = await this.cache.get<{
      exercises: CatalogExerciseDTO[];
      nextCursor: string | null;
    }>(cacheKey);
    if (cached) {
      return cached;
    }

    const rows = await this.prisma.exercise.findMany({
      where: {
        ...(!showArchived ? { isActive: true } : {}),
        ...(query.environment ? { environment: query.environment } : {}),
        ...(query.split ? { split: query.split } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { muscles: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: [{ environment: "asc" }, { split: "asc" }, { name: "asc" }, { id: "asc" }],
      take: limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });

    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? (pageRows[pageRows.length - 1]?.id ?? null) : null;

    const result = {
      exercises: pageRows.map(toCatalogExerciseDTO),
      nextCursor,
    };
    await this.cache.set(cacheKey, result, CACHE_TTL.EXERCISES_CATALOG_SECONDS);
    return result;
  }

  async createCatalogExercise(
    data: CreateCatalogExerciseBody
  ): Promise<CatalogExerciseDTO> {
    const created = await this.prisma.exercise.create({
      data: {
        slug: data.slug,
        name: data.name,
        environment: data.environment,
        split: data.split,
        muscles: data.muscles,
        equipment: data.equipment,
        level: data.level,
        measureType: data.measureType,
        defaultSets: data.defaultSets,
        defaultReps: data.defaultReps,
        defaultDurationSeconds: data.defaultDurationSeconds ?? null,
        kcalPerSet: data.kcalPerSet,
        cues: data.cues,
        animationKey: data.animationKey,
        videoPath: data.videoPath ?? null,
        posterPath: data.posterPath ?? null,
        isActive: true,
      },
    });
    await bumpCacheVersion(this.cache, cacheKeys.exercisesCatalogVersion());
    return toCatalogExerciseDTO(created);
  }

  async updateCatalogExercise(
    id: string,
    data: UpdateCatalogExerciseBody
  ): Promise<CatalogExerciseDTO> {
    const existing = await this.prisma.exercise.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError(WORKOUT_MESSAGES.EXERCISE_NOT_FOUND);
    }

    const updated = await this.prisma.exercise.update({
      where: { id: existing.id },
      data: {
        name: data.name ?? existing.name,
        environment: data.environment ?? existing.environment,
        split: data.split ?? existing.split,
        muscles: data.muscles ?? existing.muscles,
        equipment: data.equipment ?? existing.equipment,
        level: data.level ?? existing.level,
        measureType: data.measureType ?? existing.measureType,
        defaultSets: data.defaultSets ?? existing.defaultSets,
        defaultReps: data.defaultReps ?? existing.defaultReps,
        defaultDurationSeconds:
          data.defaultDurationSeconds !== undefined
            ? data.defaultDurationSeconds
            : existing.defaultDurationSeconds,
        kcalPerSet: data.kcalPerSet ?? existing.kcalPerSet,
        cues: data.cues ?? existing.cues,
        animationKey: data.animationKey ?? existing.animationKey,
        videoPath:
          data.videoPath !== undefined ? data.videoPath : existing.videoPath,
        posterPath:
          data.posterPath !== undefined ? data.posterPath : existing.posterPath,
        isActive: data.isActive ?? existing.isActive,
      },
    });
    await bumpCacheVersion(this.cache, cacheKeys.exercisesCatalogVersion());
    return toCatalogExerciseDTO(updated);
  }

  async archiveCatalogExercise(id: string): Promise<DeleteWorkoutResult> {
    const existing = await this.prisma.exercise.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundError(WORKOUT_MESSAGES.EXERCISE_NOT_FOUND);
    }
    await this.prisma.exercise.update({
      where: { id: existing.id },
      data: { isActive: false },
    });
    await bumpCacheVersion(this.cache, cacheKeys.exercisesCatalogVersion());
    return { deleted: true, id: existing.id };
  }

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
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { starterExercisesSeeded: true },
      });

      if (!user?.starterExercisesSeeded) {
        await this.prisma.$transaction([
          this.prisma.workoutExercise.createMany({
            data: DEFAULT_STARTER_EXERCISES.map((ex) => ({
              userId,
              name: ex.name,
              environment: ex.environment,
              split: ex.split,
              targetMuscle: ex.targetMuscle,
              defaultSets: ex.defaultSets,
              defaultReps: ex.defaultReps,
              measureType:
                "measureType" in ex ? ex.measureType : WorkoutMeasureType.REPS,
              defaultDurationSeconds:
                "defaultDurationSeconds" in ex ? ex.defaultDurationSeconds : null,
              kcalPerSet: ex.kcalPerSet,
              animationKey: ex.animationKey,
            })),
            skipDuplicates: true,
          }),
          this.prisma.user.update({
            where: { id: userId },
            data: { starterExercisesSeeded: true },
          }),
        ]);

        rows = await this.prisma.workoutExercise.findMany({
          where: { userId },
          orderBy: [{ split: "asc" }, { name: "asc" }],
        });
      }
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
        environment: body.environment ?? WorkoutEnvironment.HOME,
        split: body.split,
        customSplitName: customSplit,
        targetMuscle: body.targetMuscle,
        defaultSets: body.defaultSets,
        defaultReps: body.defaultReps,
        measureType: body.measureType,
        defaultDurationSeconds: body.defaultDurationSeconds ?? null,
        kcalPerSet: body.kcalPerSet,
        animationKey: body.animationKey,
      },
      create: {
        userId,
        name: body.name,
        environment: body.environment ?? WorkoutEnvironment.HOME,
        split: body.split,
        customSplitName: customSplit,
        targetMuscle: body.targetMuscle,
        defaultSets: body.defaultSets,
        defaultReps: body.defaultReps,
        measureType: body.measureType,
        defaultDurationSeconds: body.defaultDurationSeconds ?? null,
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
    let dateKey = query.date;
    if (!dateKey) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { timezone: true },
      });
      dateKey = getTodayDateKey(user?.timezone ?? DEFAULT_TIMEZONE);
    }
    const { start, end } = dayRangeFromKey(dateKey);

    const rows = await this.prisma.dailyWorkoutLog.findMany({
      where: {
        userId,
        date: { gte: start, lte: end },
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });

    const logs = rows.map(toWorkoutLogDTO);
    let totalPlannedKcal = 0;
    let totalBurnedKcal = 0;
    let completedCount = 0;

    for (const log of logs) {
      totalPlannedKcal += log.caloriesBurned;
      totalBurnedKcal += computeEarnedWorkoutBurn(log);
      if (log.completed) {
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
    const { start: dayStart, end: dayEnd } = dayRangeFromKey(body.date);
    const [user, catalogExercise, maxOrder] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { weight: true, role: true, dailyCalorieGoal: true, timezone: true },
      }),
      body.exerciseId
        ? this.prisma.exercise.findFirst({
            where: { id: body.exerciseId, isActive: true },
          })
        : Promise.resolve(null),
      typeof this.prisma.dailyWorkoutLog?.aggregate === "function"
        ? this.prisma.dailyWorkoutLog
            .aggregate({
              where: { userId, date: { gte: dayStart, lte: dayEnd } },
              _max: { sortOrder: true },
            })
            .then((agg) => agg._max.sortOrder ?? -1)
        : this.prisma.dailyWorkoutLog
            .findMany({
              where: { userId, date: { gte: dayStart, lte: dayEnd } },
              select: { sortOrder: true },
            })
            .then((rows) =>
              rows.reduce((max, row) => Math.max(max, row.sortOrder ?? 0), -1)
            ),
    ]);

    if (body.exerciseId && !catalogExercise) {
      throw new NotFoundError(WORKOUT_MESSAGES.EXERCISE_NOT_FOUND);
    }

    const resolvedName = catalogExercise?.name ?? body.exerciseName ?? "Exercise";
    const resolvedMuscle = catalogExercise?.muscles ?? body.targetMuscle;
    const resolvedSplit = (catalogExercise?.split ?? body.split) as WorkoutSplit;
    const resolvedEnvironment =
      (catalogExercise?.environment as WorkoutEnvironment) ??
      body.environment ??
      WorkoutEnvironment.HOME;
    const resolvedAnimationKey =
      catalogExercise?.animationKey ?? body.animationKey;
    const resolvedVideoPath =
      catalogExercise?.videoPath ?? body.videoPath ?? null;
    const resolvedPosterPath =
      catalogExercise?.posterPath ?? body.posterPath ?? null;

    const measureType = (body.measureType ??
      catalogExercise?.measureType ??
      WorkoutMeasureType.REPS) as WorkoutMeasureType;
    const durationSeconds =
      measureType === WorkoutMeasureType.SECONDS
        ? (body.durationSeconds ??
          catalogExercise?.defaultDurationSeconds ??
          body.reps ??
          30)
        : (body.durationSeconds ?? null);

    const caloriesBurned = calculateWorkoutCalories({
      sets: body.sets,
      reps: body.reps,
      durationSeconds,
      measureType,
      kcalPerSet: body.kcalPerSet,
      bodyWeightKg: user?.weight ?? null,
    });
    const completed = Boolean(body.completed);
    const nextSortOrder = maxOrder + 1;
    const completedSetIndices = completed
      ? Array.from({ length: body.sets }, (_, i) => i)
      : [];

    const log = await this.prisma.dailyWorkoutLog.create({
      data: {
        userId,
        exerciseId: catalogExercise?.id ?? null,
        date: parseCalendarDate(body.date),
        environment: resolvedEnvironment,
        split: resolvedSplit,
        customSplitName: body.customSplitName?.trim() || null,
        exerciseName: resolvedName,
        targetMuscle: resolvedMuscle,
        sets: body.sets,
        reps: body.reps,
        measureType,
        durationSeconds,
        kcalPerSet: body.kcalPerSet,
        caloriesBurned,
        completed,
        completedSetIndices,
        completedAt: completed ? new Date() : null,
        sortOrder: nextSortOrder,
        animationKey: resolvedAnimationKey,
        videoPath: resolvedVideoPath,
        posterPath: resolvedPosterPath,
        notes: body.notes?.trim() || null,
      },
    });

    await Promise.all([
      bumpCacheVersion(this.cache, cacheKeys.dashboardStatsVersion(userId)),
      this.cache.del(cacheKeys.userProfile(userId)),
    ]);
    if (completed && user) {
      void awardEligibleBadges(this.prisma, {
        id: userId,
        role: user.role,
        dailyCalorieGoal: user.dailyCalorieGoal,
        timezone: user.timezone,
      }).catch(() => undefined);
    }
    return toWorkoutLogDTO(log);
  }

  async addSplitRoutineToDay(
    userId: string,
    body: AddSplitRoutineBody
  ): Promise<{ addedCount: number; skippedCount: number; logs: WorkoutLogDTO[] }> {
    const exercises = await this.listExercises(userId);
    const customLabel = body.customSplitName?.trim().toLowerCase();

    const matching = exercises.filter((ex) => {
      if (body.split === WorkoutSplit.CUSTOM && customLabel) {
        return (
          ex.split === WorkoutSplit.CUSTOM &&
          (ex.customSplitName ?? "").toLowerCase() === customLabel
        );
      }
      return ex.split === body.split;
    });

    if (matching.length === 0) {
      throw new NotFoundError(WORKOUT_MESSAGES.SPLIT_EMPTY);
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { weight: true, role: true, dailyCalorieGoal: true, timezone: true },
    });
    const dateUtc = parseCalendarDate(body.date);
    const { start, end } = dayRangeFromKey(body.date);

    const { createdLogs, skippedCount } = await this.prisma.$transaction(
      async (tx) => {
        const existingLogs = await tx.dailyWorkoutLog.findMany({
          where: {
            userId,
            date: { gte: start, lte: end },
          },
          select: { exerciseName: true, sortOrder: true },
        });
        const existingNames = new Set(
          existingLogs.map((l) => l.exerciseName.trim().toLowerCase())
        );
        let nextSortOrder =
          existingLogs.reduce(
            (max, l) => Math.max(max, l.sortOrder ?? 0),
            -1
          ) + 1;

        const toAdd = matching.filter(
          (ex) => !existingNames.has(ex.name.trim().toLowerCase())
        );

        const rowsToInsert = toAdd.map((ex) => {
          const measureType = (ex.measureType ??
            WorkoutMeasureType.REPS) as WorkoutMeasureType;
          const durationSeconds =
            measureType === WorkoutMeasureType.SECONDS
              ? (ex.defaultDurationSeconds ?? ex.defaultReps ?? 30)
              : (ex.defaultDurationSeconds ?? null);

          return {
            userId,
            date: dateUtc,
            environment: ex.environment ?? WorkoutEnvironment.HOME,
            split: ex.split,
            customSplitName: ex.customSplitName,
            exerciseName: ex.name,
            targetMuscle: ex.targetMuscle,
            sets: ex.defaultSets,
            reps: ex.defaultReps,
            measureType,
            durationSeconds,
            kcalPerSet: ex.kcalPerSet,
            caloriesBurned: calculateWorkoutCalories({
              sets: ex.defaultSets,
              reps: ex.defaultReps,
              durationSeconds,
              measureType,
              kcalPerSet: ex.kcalPerSet,
              bodyWeightKg: user?.weight ?? null,
            }),
            completed: false,
            completedAt: null,
            sortOrder: nextSortOrder++,
            animationKey: ex.animationKey,
            videoPath: ex.videoPath ?? null,
            posterPath: ex.posterPath ?? null,
          };
        });

        let created = [];
        if (
          rowsToInsert.length > 0 &&
          typeof tx.dailyWorkoutLog.createMany === "function"
        ) {
          await tx.dailyWorkoutLog.createMany({ data: rowsToInsert });
          const insertedNames = new Set(
            rowsToInsert.map((r) => r.exerciseName)
          );
          const dayRows = await tx.dailyWorkoutLog.findMany({
            where: {
              userId,
              date: { gte: start, lte: end },
            },
            orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
          });
          created = dayRows.filter((r) => insertedNames.has(r.exerciseName));
        } else {
          for (const data of rowsToInsert) {
            const row = await tx.dailyWorkoutLog.create({ data });
            created.push(row);
          }
        }

        return {
          createdLogs: created,
          skippedCount: matching.length - toAdd.length,
        };
      }
    );

    await Promise.all([
      bumpCacheVersion(this.cache, cacheKeys.dashboardStatsVersion(userId)),
      this.cache.del(cacheKeys.userProfile(userId)),
    ]);
    return {
      addedCount: createdLogs.length,
      skippedCount,
      logs: createdLogs.map(toWorkoutLogDTO),
    };
  }

  async updateWorkoutLog(
    userId: string,
    id: string,
    updates: UpdateWorkoutLogBody
  ): Promise<WorkoutLogDTO> {
    const [existing, user] = await Promise.all([
      this.prisma.dailyWorkoutLog.findFirst({
        where: { id, userId },
      }),
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { weight: true, role: true, dailyCalorieGoal: true, timezone: true },
      }),
    ]);

    if (!existing) {
      throw new NotFoundError(WORKOUT_MESSAGES.LOG_NOT_FOUND);
    }

    const nextSets = updates.sets ?? existing.sets;
    const nextReps = updates.reps ?? existing.reps;
    const nextMeasureType = (updates.measureType ??
      existing.measureType ??
      WorkoutMeasureType.REPS) as WorkoutMeasureType;
    const nextDurationSeconds =
      updates.durationSeconds !== undefined
        ? updates.durationSeconds
        : existing.durationSeconds;
    const nextKcalPerSet = updates.kcalPerSet ?? existing.kcalPerSet;
    const nextCaloriesBurned = calculateWorkoutCalories({
      sets: nextSets,
      reps: nextReps,
      durationSeconds: nextDurationSeconds,
      measureType: nextMeasureType,
      kcalPerSet: nextKcalPerSet,
      bodyWeightKg: user?.weight ?? null,
    });
    let nextCompletedSetIndices: number[] =
      existing.completedSetIndices && existing.completedSetIndices.length > 0
        ? existing.completedSetIndices.filter((idx) => idx >= 0 && idx < nextSets)
        : existing.completed
          ? Array.from({ length: nextSets }, (_, i) => i)
          : [];

    if (updates.completedSetIndices !== undefined) {
      nextCompletedSetIndices = Array.from(
        new Set(
          updates.completedSetIndices.filter((idx) => idx >= 0 && idx < nextSets)
        )
      ).sort((a, b) => a - b);
    } else if (updates.completed !== undefined) {
      nextCompletedSetIndices = updates.completed
        ? Array.from({ length: nextSets }, (_, i) => i)
        : [];
    }

    const nextCompleted =
      updates.completedSetIndices !== undefined
        ? nextCompletedSetIndices.length >= nextSets && nextSets > 0
        : updates.completed !== undefined
          ? updates.completed
          : nextCompletedSetIndices.length >= nextSets && nextSets > 0;
    const completedChanged = nextCompleted !== existing.completed;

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
        measureType: nextMeasureType,
        durationSeconds: nextDurationSeconds,
        kcalPerSet: nextKcalPerSet,
        caloriesBurned: nextCaloriesBurned,
        completed: nextCompleted,
        completedSetIndices: nextCompletedSetIndices,
        completedAt: completedChanged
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

    await Promise.all([
      bumpCacheVersion(this.cache, cacheKeys.dashboardStatsVersion(userId)),
      this.cache.del(cacheKeys.userProfile(userId)),
    ]);
    if (nextCompleted && user) {
      void awardEligibleBadges(this.prisma, {
        id: userId,
        role: user.role,
        dailyCalorieGoal: user.dailyCalorieGoal,
        timezone: user.timezone,
      }).catch(() => undefined);
    }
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
    await Promise.all([
      bumpCacheVersion(this.cache, cacheKeys.dashboardStatsVersion(userId)),
      this.cache.del(cacheKeys.userProfile(userId)),
    ]);
    return { deleted: true, id: existing.id };
  }

  async reorderWorkoutLogs(
    userId: string,
    dateKey: string,
    orderedIds: string[]
  ): Promise<{ updatedCount: number }> {
    const { start, end } = dayRangeFromKey(dateKey);
    const owned = await this.prisma.dailyWorkoutLog.findMany({
      where: { userId, date: { gte: start, lte: end }, id: { in: orderedIds } },
      select: { id: true },
    });
    const ownedSet = new Set(owned.map((r) => r.id));
    const filteredIds = orderedIds.filter((id) => ownedSet.has(id));

    await this.prisma.$transaction(
      filteredIds.map((id, index) =>
        this.prisma.dailyWorkoutLog.update({
          where: { id },
          data: { sortOrder: index },
        })
      )
    );

    return { updatedCount: filteredIds.length };
  }

  async getWeeklySchedule(userId: string) {
    const rows = await this.prisma.weeklyWorkoutSchedule.findMany({
      where: { userId },
      orderBy: { dayOfWeek: "asc" },
    });
    const byDay = new Map(rows.map((r) => [r.dayOfWeek, r]));
    const days = Array.from({ length: 7 }, (_, dayOfWeek) => {
      const existing = byDay.get(dayOfWeek);
      return {
        dayOfWeek,
        split: (existing?.split as WorkoutSplit | null) ?? null,
        isRestDay: existing ? existing.isRestDay : dayOfWeek === 5,
        customName: existing?.customName ?? null,
      };
    });
    return { days };
  }

  async updateWeeklySchedule(
    userId: string,
    days: Array<{
      dayOfWeek: number;
      split: WorkoutSplit | null;
      isRestDay: boolean;
      customName?: string | null;
    }>
  ) {
    await this.prisma.$transaction(
      days.map((d) =>
        this.prisma.weeklyWorkoutSchedule.upsert({
          where: { userId_dayOfWeek: { userId, dayOfWeek: d.dayOfWeek } },
          update: {
            split: d.isRestDay ? null : d.split,
            isRestDay: d.isRestDay,
            customName: d.customName ?? null,
          },
          create: {
            userId,
            dayOfWeek: d.dayOfWeek,
            split: d.isRestDay ? null : d.split,
            isRestDay: d.isRestDay,
            customName: d.customName ?? null,
          },
        })
      )
    );
    return this.getWeeklySchedule(userId);
  }

  async syncGithubExercises() {
    const items = await fetchWorkoutCatalogFromGithub();
    const CHUNK_SIZE = 20;
    let syncedCount = 0;

    for (let i = 0; i < items.length; i += CHUNK_SIZE) {
      const chunk = items.slice(i, i + CHUNK_SIZE);
      await Promise.all(
        chunk.map((item) =>
          this.prisma.exercise.upsert({
            where: { slug: item.slug },
            update: {
              videoPath: item.videoPath,
              posterPath: item.posterPath,
            },
            create: {
              ...item,
              isActive: true,
            },
          })
        )
      );
      syncedCount += chunk.length;
    }

    await bumpCacheVersion(this.cache, cacheKeys.exercisesCatalogVersion());
    return { syncedCount };
  }
}
