-- Enforce case-insensitive uniqueness for non-null usernames
CREATE UNIQUE INDEX IF NOT EXISTS "User_username_lower_idx"
  ON "User" (LOWER("username"))
  WHERE "username" IS NOT NULL;
