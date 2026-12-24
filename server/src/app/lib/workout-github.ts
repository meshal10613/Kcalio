import { WorkoutEnvironment, WorkoutMeasureType, WorkoutSplit } from "../../generated/prisma/client";
import { WorkoutAnimationKey } from "./nutrition";

export interface GithubExerciseEntry {
  slug: string;
  name: string;
  primaryMuscle?: string;
  secondaryMuscles?: string[];
  equipment?: string[];
  level?: string;
  type?: string;
  cues?: string[];
  video?: {
    path?: string;
  };
}

export interface MappedCatalogExercise {
  slug: string;
  name: string;
  environment: WorkoutEnvironment;
  split: WorkoutSplit;
  muscles: string;
  equipment: string;
  level: string;
  measureType: WorkoutMeasureType;
  defaultSets: number;
  defaultReps: number;
  defaultDurationSeconds: number | null;
  kcalPerSet: number;
  cues: string[];
  animationKey: string;
  videoPath: string | null;
  posterPath: string | null;
}

function mapPrimaryMuscleToSplit(primaryMuscle?: string, type?: string): WorkoutSplit {
  const m = (primaryMuscle ?? "").toLowerCase();
  if (m === "chest") return WorkoutSplit.CHEST_DAY;
  if (m === "lats" || m === "traps" || m === "lowerback" || m === "upperback" || m === "back") {
    return WorkoutSplit.BACK_DAY;
  }
  if (
    m === "quads" ||
    m === "hamstrings" ||
    m === "glutes" ||
    m === "calves" ||
    m === "adductors" ||
    m === "abductors"
  ) {
    return WorkoutSplit.LEG_DAY;
  }
  if (m === "shoulders" || m === "delts") return WorkoutSplit.SHOULDER_DAY;
  if (m === "biceps" || m === "triceps" || m === "forearms") return WorkoutSplit.ARM_DAY;
  if (m === "abs" || m === "obliques" || m === "core") return WorkoutSplit.CORE_ABS;
  if (m === "cardio" || type === "plyometric" || type === "cardio") {
    return WorkoutSplit.CARDIO_HIIT;
  }
  return WorkoutSplit.FULL_BODY;
}

function mapEnvironment(equipmentList?: string[]): WorkoutEnvironment {
  if (!equipmentList || equipmentList.length === 0) {
    return WorkoutEnvironment.HOME;
  }
  const homeAllowed = new Set(["bodyweight", "mat", "none", "towel", "wall", "chair"]);
  const isHomeOnly = equipmentList.every((eq) => homeAllowed.has(eq.toLowerCase()));
  return isHomeOnly ? WorkoutEnvironment.HOME : WorkoutEnvironment.GYM;
}

function mapAnimationKey(slug: string, split: WorkoutSplit): WorkoutAnimationKey {
  const s = slug.toLowerCase();
  if (s.includes("push-up") || s.includes("pushup")) return WorkoutAnimationKey.PUSHUP;
  if (s.includes("plank") || s.includes("dead-bug") || s.includes("sit-up") || s.includes("crunch")) {
    return WorkoutAnimationKey.PLANK;
  }
  if (s.includes("squat") || s.includes("calf") || s.includes("glute")) return WorkoutAnimationKey.SQUAT;
  if (s.includes("lunge")) return WorkoutAnimationKey.LUNGE;
  if (s.includes("curl")) return WorkoutAnimationKey.CURL;
  if (s.includes("row") || s.includes("pull") || s.includes("chin")) return WorkoutAnimationKey.PULL;
  if (s.includes("press") || s.includes("fly")) return WorkoutAnimationKey.PRESS;
  if (split === WorkoutSplit.CARDIO_HIIT) return WorkoutAnimationKey.CARDIO;
  return WorkoutAnimationKey.FULL_BODY;
}

function isTimedHold(slug: string): boolean {
  const s = slug.toLowerCase();
  return (
    s.includes("plank") ||
    s.includes("hold") ||
    s.includes("superman") ||
    s.includes("foam-rolling") ||
    s.includes("stretch") ||
    s.includes("mobilization")
  );
}

export async function fetchWorkoutCatalogFromGithub(options?: {
  repo?: string;
  ref?: string;
  githubToken?: string;
}): Promise<MappedCatalogExercise[]> {
  const repo = options?.repo || process.env.WORKOUT_GITHUB_REPO || "namnq/workout-free-videos";
  const ref = options?.ref || process.env.WORKOUT_GITHUB_REF || "v2.2.0";
  const token = (options?.githubToken ?? process.env.GITHUB_TOKEN ?? "").trim();

  const headers: Record<string, string> = {
    "User-Agent": "Kcalio-App",
    Accept: "application/vnd.github.raw+json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  let rawExercises: GithubExerciseEntry[] | null = null;
  const apiUrl = `https://api.github.com/repos/${repo}/contents/data/exercises.json?ref=${encodeURIComponent(ref)}`;

  try {
    const res = await fetch(apiUrl, { headers });
    if (res.ok) {
      rawExercises = (await res.json()) as GithubExerciseEntry[];
    }
  } catch {
    // Fall back to raw.githubusercontent.com below
  }

  if (!rawExercises) {
    const rawUrl = `https://raw.githubusercontent.com/${repo}/${encodeURIComponent(ref)}/data/exercises.json`;
    const res = await fetch(rawUrl, {
      headers: { "User-Agent": "Kcalio-App" },
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch exercises from GitHub (${res.status}).`);
    }
    rawExercises = (await res.json()) as GithubExerciseEntry[];
  }

  return rawExercises.map((ex) => {
    const split = mapPrimaryMuscleToSplit(ex.primaryMuscle, ex.type);
    const environment = mapEnvironment(ex.equipment);
    const timed = isTimedHold(ex.slug);
    const muscles = [ex.primaryMuscle, ...(ex.secondaryMuscles ?? [])]
      .filter((m): m is string => Boolean(m && m.trim()))
      .join(", ");

    const videoRelPath = ex.video?.path?.replace(/^\/+/, "") ?? "";
    const videoUrl = videoRelPath
      ? `https://raw.githubusercontent.com/${repo}/${encodeURIComponent(ref)}/${videoRelPath}`
      : null;

    return {
      slug: ex.slug,
      name: ex.name,
      environment,
      split,
      muscles: muscles || "fullBody",
      equipment: (ex.equipment && ex.equipment.length > 0 ? ex.equipment.join(", ") : "bodyweight"),
      level: ex.level || "beginner",
      measureType: timed ? WorkoutMeasureType.SECONDS : WorkoutMeasureType.REPS,
      defaultSets: 3,
      defaultReps: timed ? 1 : 12,
      defaultDurationSeconds: timed ? 30 : null,
      kcalPerSet: environment === WorkoutEnvironment.GYM ? 22 : 16,
      cues: Array.isArray(ex.cues) ? ex.cues.slice(0, 4) : [],
      animationKey: mapAnimationKey(ex.slug, split),
      videoPath: videoUrl,
      posterPath: null,
    };
  });
}
