-- Enable pg_trgm for fast case-insensitive substring searches
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS "FoodItem_name_trgm_idx"
  ON "FoodItem" USING GIN ("name" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "FoodItem_category_trgm_idx"
  ON "FoodItem" USING GIN ("category" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "Exercise_name_trgm_idx"
  ON "Exercise" USING GIN ("name" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "Exercise_muscles_trgm_idx"
  ON "Exercise" USING GIN ("muscles" gin_trgm_ops);
