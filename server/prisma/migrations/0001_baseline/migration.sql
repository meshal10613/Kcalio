-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('PENDING', 'ACTIVE', 'BLOCKED');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MAN', 'WOMAN');

-- CreateEnum
CREATE TYPE "MealPeriod" AS ENUM ('MIDNIGHT_SNACK', 'PRE_DAWN', 'BREAKFAST', 'MORNING_SNACK', 'LUNCH', 'AFTERNOON_SNACK', 'DINNER', 'SUPPER');

-- CreateEnum
CREATE TYPE "CookingStyle" AS ENUM ('LIGHT_JHOL', 'STANDARD', 'RICH_BHUNA');

-- CreateEnum
CREATE TYPE "WorkoutSplit" AS ENUM ('CHEST_DAY', 'BACK_DAY', 'LEG_DAY', 'SHOULDER_DAY', 'ARM_DAY', 'CORE_ABS', 'FULL_BODY', 'CARDIO_HIIT', 'PUSH', 'PULL', 'CUSTOM');

-- CreateEnum
CREATE TYPE "WorkoutMeasureType" AS ENUM ('REPS', 'SECONDS');

-- CreateEnum
CREATE TYPE "WorkoutEnvironment" AS ENUM ('HOME', 'GYM');

-- CreateEnum
CREATE TYPE "FoodRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "mustChangePassword" BOOLEAN NOT NULL DEFAULT false,
    "otp" TEXT,
    "otpExpiresIn" TIMESTAMP(3),
    "otpAttempts" INTEGER NOT NULL DEFAULT 0,
    "resetToken" TEXT,
    "resetTokenExpiry" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BodyMetricLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "weight" DOUBLE PRECISION NOT NULL,
    "height" DOUBLE PRECISION NOT NULL,
    "bmi" DOUBLE PRECISION NOT NULL,
    "bmr" INTEGER,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BodyMetricLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FoodItem" (
    "id" TEXT NOT NULL,
    "createdById" TEXT,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'Meals',
    "kcalPer100g" DOUBLE PRECISION NOT NULL,
    "proteinPer100g" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "carbsPer100g" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "fatPer100g" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "defaultCookingStyle" "CookingStyle" NOT NULL DEFAULT 'STANDARD',
    "imageUrl" TEXT,
    "thumbUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FoodItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FoodRequest" (
    "id" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "category" TEXT,
    "note" TEXT,
    "suggestedKcalPer100g" DOUBLE PRECISION,
    "suggestedProteinPer100g" DOUBLE PRECISION,
    "suggestedCarbsPer100g" DOUBLE PRECISION,
    "suggestedFatPer100g" DOUBLE PRECISION,
    "suggestedCookingStyle" "CookingStyle",
    "imageUrl" TEXT,
    "thumbUrl" TEXT,
    "status" "FoodRequestStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "foodItemId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FoodRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MealLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "foodItemId" TEXT,
    "date" TIMESTAMP(3) NOT NULL,
    "eatenAt" TIMESTAMP(3),
    "period" "MealPeriod" NOT NULL,
    "foodName" TEXT NOT NULL,
    "foodImageUrl" TEXT,
    "category" TEXT NOT NULL DEFAULT 'Meals',
    "grams" DOUBLE PRECISION NOT NULL,
    "kcalPer100g" DOUBLE PRECISION NOT NULL,
    "totalKcal" DOUBLE PRECISION NOT NULL,
    "proteinGrams" DOUBLE PRECISION,
    "carbsGrams" DOUBLE PRECISION,
    "fatGrams" DOUBLE PRECISION,
    "macrosEstimated" BOOLEAN NOT NULL DEFAULT false,
    "cookingStyle" "CookingStyle" NOT NULL DEFAULT 'STANDARD',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MealLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PushSubscription" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PushSubscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "url" TEXT NOT NULL DEFAULT '/dashboard',
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "registrationEnabled" BOOLEAN NOT NULL DEFAULT true,
    "loginEnabled" BOOLEAN NOT NULL DEFAULT true,
    "maintenanceMode" BOOLEAN NOT NULL DEFAULT false,
    "foodRequestsEnabled" BOOLEAN NOT NULL DEFAULT true,
    "publicProfilesEnabled" BOOLEAN NOT NULL DEFAULT true,
    "pushNotificationsEnabled" BOOLEAN NOT NULL DEFAULT true,
    "defaultDailyCalorieGoal" INTEGER NOT NULL DEFAULT 2000,
    "maxPendingFoodRequests" INTEGER NOT NULL DEFAULT 5,
    "announcementBanner" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "username" TEXT,
    "email" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "status" "UserStatus" NOT NULL DEFAULT 'PENDING',
    "isProfilePublic" BOOLEAN NOT NULL DEFAULT true,
    "phoneNumber" TEXT,
    "dateOfBirth" TIMESTAMP(3),
    "height" DOUBLE PRECISION,
    "weight" DOUBLE PRECISION,
    "gender" "Gender",
    "avatar" TEXT,
    "dailyCalorieGoal" INTEGER NOT NULL DEFAULT 2000,
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Dhaka',
    "starterExercisesSeeded" BOOLEAN NOT NULL DEFAULT false,
    "revokedBefore" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserBadge" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "badgeKey" TEXT NOT NULL,
    "earnedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserBadge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Exercise" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "environment" "WorkoutEnvironment" NOT NULL DEFAULT 'HOME',
    "split" "WorkoutSplit" NOT NULL DEFAULT 'FULL_BODY',
    "muscles" TEXT NOT NULL,
    "equipment" TEXT NOT NULL DEFAULT 'bodyweight',
    "level" TEXT NOT NULL DEFAULT 'beginner',
    "measureType" "WorkoutMeasureType" NOT NULL DEFAULT 'REPS',
    "defaultSets" INTEGER NOT NULL DEFAULT 3,
    "defaultReps" INTEGER NOT NULL DEFAULT 12,
    "defaultDurationSeconds" INTEGER,
    "kcalPerSet" DOUBLE PRECISION NOT NULL DEFAULT 16,
    "cues" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "animationKey" TEXT NOT NULL DEFAULT 'full_body',
    "videoPath" TEXT,
    "posterPath" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Exercise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkoutExercise" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "environment" "WorkoutEnvironment" NOT NULL DEFAULT 'HOME',
    "split" "WorkoutSplit" NOT NULL DEFAULT 'FULL_BODY',
    "customSplitName" TEXT,
    "targetMuscle" TEXT NOT NULL DEFAULT 'Full Body',
    "defaultSets" INTEGER NOT NULL DEFAULT 3,
    "defaultReps" INTEGER NOT NULL DEFAULT 12,
    "measureType" "WorkoutMeasureType" NOT NULL DEFAULT 'REPS',
    "defaultDurationSeconds" INTEGER,
    "kcalPerSet" DOUBLE PRECISION NOT NULL DEFAULT 18,
    "animationKey" TEXT NOT NULL DEFAULT 'full_body',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkoutExercise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyWorkoutLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "exerciseId" TEXT,
    "date" TIMESTAMP(3) NOT NULL,
    "environment" "WorkoutEnvironment" NOT NULL DEFAULT 'HOME',
    "split" "WorkoutSplit" NOT NULL DEFAULT 'FULL_BODY',
    "customSplitName" TEXT,
    "exerciseName" TEXT NOT NULL,
    "targetMuscle" TEXT NOT NULL DEFAULT 'Full Body',
    "sets" INTEGER NOT NULL,
    "reps" INTEGER NOT NULL,
    "measureType" "WorkoutMeasureType" NOT NULL DEFAULT 'REPS',
    "durationSeconds" INTEGER,
    "kcalPerSet" DOUBLE PRECISION NOT NULL,
    "caloriesBurned" INTEGER NOT NULL,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "completedSetIndices" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "completedAt" TIMESTAMP(3),
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "animationKey" TEXT NOT NULL DEFAULT 'full_body',
    "videoPath" TEXT,
    "posterPath" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DailyWorkoutLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeeklyWorkoutSchedule" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dayOfWeek" INTEGER NOT NULL,
    "split" "WorkoutSplit",
    "isRestDay" BOOLEAN NOT NULL DEFAULT false,
    "customName" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WeeklyWorkoutSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Account_userId_key" ON "Account"("userId");

-- CreateIndex
CREATE INDEX "BodyMetricLog_userId_date_idx" ON "BodyMetricLog"("userId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "BodyMetricLog_userId_date_key" ON "BodyMetricLog"("userId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "FoodItem_normalizedName_key" ON "FoodItem"("normalizedName");

-- CreateIndex
CREATE INDEX "FoodItem_isActive_category_idx" ON "FoodItem"("isActive", "category");

-- CreateIndex
CREATE INDEX "FoodItem_createdById_idx" ON "FoodItem"("createdById");

-- CreateIndex
CREATE INDEX "FoodRequest_status_createdAt_idx" ON "FoodRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "FoodRequest_requesterId_createdAt_idx" ON "FoodRequest"("requesterId", "createdAt");

-- CreateIndex
CREATE INDEX "FoodRequest_requesterId_normalizedName_status_idx" ON "FoodRequest"("requesterId", "normalizedName", "status");

-- CreateIndex
CREATE INDEX "MealLog_userId_date_createdAt_idx" ON "MealLog"("userId", "date", "createdAt");

-- CreateIndex
CREATE INDEX "MealLog_foodItemId_idx" ON "MealLog"("foodItemId");

-- CreateIndex
CREATE UNIQUE INDEX "PushSubscription_endpoint_key" ON "PushSubscription"("endpoint");

-- CreateIndex
CREATE INDEX "PushSubscription_userId_idx" ON "PushSubscription"("userId");

-- CreateIndex
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Notification_userId_readAt_idx" ON "Notification"("userId", "readAt");

-- CreateIndex
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "UserBadge_userId_idx" ON "UserBadge"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "UserBadge_userId_badgeKey_key" ON "UserBadge"("userId", "badgeKey");

-- CreateIndex
CREATE UNIQUE INDEX "Exercise_slug_key" ON "Exercise"("slug");

-- CreateIndex
CREATE INDEX "Exercise_environment_isActive_idx" ON "Exercise"("environment", "isActive");

-- CreateIndex
CREATE INDEX "Exercise_split_isActive_idx" ON "Exercise"("split", "isActive");

-- CreateIndex
CREATE INDEX "WorkoutExercise_userId_split_idx" ON "WorkoutExercise"("userId", "split");

-- CreateIndex
CREATE UNIQUE INDEX "WorkoutExercise_userId_name_key" ON "WorkoutExercise"("userId", "name");

-- CreateIndex
CREATE INDEX "DailyWorkoutLog_userId_date_createdAt_idx" ON "DailyWorkoutLog"("userId", "date", "createdAt");

-- CreateIndex
CREATE INDEX "DailyWorkoutLog_exerciseId_idx" ON "DailyWorkoutLog"("exerciseId");

-- CreateIndex
CREATE INDEX "WeeklyWorkoutSchedule_userId_idx" ON "WeeklyWorkoutSchedule"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "WeeklyWorkoutSchedule_userId_dayOfWeek_key" ON "WeeklyWorkoutSchedule"("userId", "dayOfWeek");

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BodyMetricLog" ADD CONSTRAINT "BodyMetricLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FoodItem" ADD CONSTRAINT "FoodItem_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FoodRequest" ADD CONSTRAINT "FoodRequest_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FoodRequest" ADD CONSTRAINT "FoodRequest_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FoodRequest" ADD CONSTRAINT "FoodRequest_foodItemId_fkey" FOREIGN KEY ("foodItemId") REFERENCES "FoodItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MealLog" ADD CONSTRAINT "MealLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MealLog" ADD CONSTRAINT "MealLog_foodItemId_fkey" FOREIGN KEY ("foodItemId") REFERENCES "FoodItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PushSubscription" ADD CONSTRAINT "PushSubscription_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserBadge" ADD CONSTRAINT "UserBadge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkoutExercise" ADD CONSTRAINT "WorkoutExercise_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyWorkoutLog" ADD CONSTRAINT "DailyWorkoutLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyWorkoutLog" ADD CONSTRAINT "DailyWorkoutLog_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "Exercise"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyWorkoutSchedule" ADD CONSTRAINT "WeeklyWorkoutSchedule_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
