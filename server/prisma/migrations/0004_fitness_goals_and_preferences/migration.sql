-- Add personalized fitness goals, target weight, activity level, dietary preference, language, and theme preferences
DO $$ BEGIN
  CREATE TYPE "FitnessGoal" AS ENUM (
    'LOSE_WEIGHT',
    'GAIN_WEIGHT',
    'GAIN_MUSCLE',
    'BODY_RECOMPOSITION',
    'MAINTAIN_WEIGHT',
    'IMPROVE_FITNESS'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "ActivityLevel" AS ENUM (
    'SEDENTARY',
    'LIGHT',
    'MODERATE',
    'ACTIVE',
    'VERY_ACTIVE'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "DietaryPreference" AS ENUM (
    'BALANCED',
    'HIGH_PROTEIN',
    'LOW_CARB',
    'VEGETARIAN',
    'HALAL_TRADITIONAL'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "fitnessGoal" "FitnessGoal" NOT NULL DEFAULT 'MAINTAIN_WEIGHT',
  ADD COLUMN IF NOT EXISTS "targetWeight" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "activityLevel" "ActivityLevel" NOT NULL DEFAULT 'MODERATE',
  ADD COLUMN IF NOT EXISTS "dietaryPreference" "DietaryPreference" NOT NULL DEFAULT 'BALANCED',
  ADD COLUMN IF NOT EXISTS "preferredLanguage" TEXT NOT NULL DEFAULT 'en',
  ADD COLUMN IF NOT EXISTS "themePreference" TEXT NOT NULL DEFAULT 'light';
