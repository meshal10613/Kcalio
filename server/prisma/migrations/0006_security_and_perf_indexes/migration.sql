-- Drop unused plaintext refreshToken column from Session
ALTER TABLE "Session" DROP COLUMN IF EXISTS "refreshToken";

-- Enable pg_trgm and restore GIN trigram indexes for fast ILIKE searches
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS "FoodItem_name_trgm_idx"
  ON "FoodItem" USING GIN ("name" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "FoodItem_category_trgm_idx"
  ON "FoodItem" USING GIN ("category" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "Exercise_name_trgm_idx"
  ON "Exercise" USING GIN ("name" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "Exercise_muscles_trgm_idx"
  ON "Exercise" USING GIN ("muscles" gin_trgm_ops);

-- Composite indexes for hot Session and DailyWorkoutLog queries
CREATE INDEX IF NOT EXISTS "Session_userId_revokedAt_expiresAt_idx"
  ON "Session"("userId", "revokedAt", "expiresAt");

CREATE INDEX IF NOT EXISTS "DailyWorkoutLog_userId_date_sortOrder_idx"
  ON "DailyWorkoutLog"("userId", "date", "sortOrder");
