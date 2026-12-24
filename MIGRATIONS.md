# Kcalio Database Migration & Rollback Runbook

This runbook documents the schema and data migrations introduced across the security, data-integrity, global food catalog, 8-slot timeline, notifications, and workout catalog updates, along with the rehearsal verification results and rollback procedures.

---

## 1. Migrations Included

1. **Global Food Catalog & Food Requests (`server/src/app/seed/migrate-foods.ts`)**
   - Admin-owned legacy `FoodItem` rows become global `FoodItem` records merged by `normalizedName` (`trim().toLowerCase()`).
   - Non-admin legacy `FoodItem` rows become `PENDING` `FoodRequest` records (skipping items already in the global catalog or already pending for the same requester).
   - Historical `MealLog` rows keep their `totalKcal` and macro snapshots intact and are linked to `foodItemId` when `foodName` matches `normalizedName`.
2. **8-Slot Meal Timeline (`server/src/app/seed/migrate-slots.ts`)**
   - Maps legacy 5-period `MealLog.period` values to the 8-slot `MealPeriod` enum without inventing `eatenAt` timestamps or altering `totalKcal`:
     - `MORNING` → `BREAKFAST`
     - `MIDDAY` → `LUNCH`
     - `AFTERNOON` → `AFTERNOON_SNACK`
     - `EVENING` → `DINNER`
     - `SNACK` → `SUPPER`
3. **Workout Catalog & Performance Indexes**
   - Seeds the shared `Exercise` catalog (`home-exercises.v2.2.0.json` + SVG-fallback + GYM starters).
   - Adds composite query indexes (`MealLog(userId, date, createdAt)`, `DailyWorkoutLog(userId, date, createdAt)`) and drops unused `[userId, period]` / `[userId, split]` indexes.

---

## 2. Rehearsal Procedure (Copy of Data)

Always rehearse against a cloned database before touching production:

```bash
# 1. Take a pre-migration custom-format backup of production/staging
pg_dump "$SOURCE_DATABASE_URL" --format=custom --no-owner --no-acl -f kcalio_pre_migration.dump

# 2. Restore into an isolated rehearsal database
createdb -h 127.0.0.1 -p 5433 -U postgres kcalio_rehearsal
pg_restore -h 127.0.0.1 -p 5433 -U postgres -d kcalio_rehearsal --no-owner --no-acl kcalio_pre_migration.dump

# 3. Push schema and run the migration rehearsal script
DATABASE_URL="postgresql://postgres@127.0.0.1:5433/kcalio_rehearsal?schema=public" pnpm --dir server db:push
DATABASE_URL="postgresql://postgres@127.0.0.1:5433/kcalio_rehearsal?schema=public" pnpm --dir server exec tsx src/app/seed/rehearse-migrations.ts
```

### Observed Rehearsal Results (`kcalio_rehearsal`)

Executed against isolated PostgreSQL 18.4 (`127.0.0.1:5433/kcalio_rehearsal`) via `server/src/app/seed/rehearse-migrations.ts`:

| Metric | Before Migration | After Migration (Run 1) | Idempotency Check (Run 2) | Status |
| --- | --- | --- | --- | --- |
| Users | 3 | 3 | 3 | Preserved |
| Legacy Foods → Global `FoodItem` | 6 legacy (3 admin, 3 user) | 2 global (merged duplicate admin food) | +0 created | Verified |
| `FoodRequest` (`PENDING`) | 0 | 2 (user-unique foods) | +0 created | Verified |
| `MealLog` row count | 5 | 5 | 5 | Preserved (0 lost) |
| `MealLog` linked to `foodItemId` | 0 | 3 | +0 linked | Verified |
| `MealLog` with `eatenAt IS NOT NULL` | 0 | 0 | 0 | No invented timestamps |
| **Total `SUM(totalKcal)` (All Users)** | **1,752 kcal** | **1,752 kcal** | **1,752 kcal** | **0 kcal drift** |
| User A `MealLog` count / `totalKcal` | 3 rows / 1,261 kcal | 3 rows / 1,261 kcal | 3 rows / 1,261 kcal | **Exact match** |
| User B `MealLog` count / `totalKcal` | 2 rows / 491 kcal | 2 rows / 491 kcal | 2 rows / 491 kcal | **Exact match** |

---

## 3. Rollback Steps

### Option A: Full Database Rollback (Recommended for Production Incidents)

If a deployment issue requires reverting both schema and data to the pre-migration state:

1. **Stop application traffic** (scale down or stop `server` and `client` containers/processes so no new writes occur):
   ```bash
   docker compose stop server client
   ```
2. **Restore the pre-migration backup** into the target database (or point `DATABASE_URL` to a fresh restored database):
   ```bash
   pg_restore --clean --if-exists --no-owner --no-acl -d "$DATABASE_URL" kcalio_pre_migration.dump
   ```
3. **Flush Redis cache keys** (so stale versioned keys or cached profiles are cleared):
   ```bash
   redis-cli -u "$REDIS_URL" FLUSHDB
   ```
4. **Deploy the previous application image/commit** and restart `server` and `client`.

### Option B: Targeted Logical Data Rollback (Zero-Downtime / No Dump Restore)

If only slot labels or food links need to be reverted without dropping new rows:

1. **Revert 8-slot `MealPeriod` values back to the legacy 5-period mapping** (for rows without `eatenAt`):
   ```sql
   BEGIN;
   UPDATE "MealLog" SET "period" = 'MORNING'   WHERE "period" = 'BREAKFAST'       AND "eatenAt" IS NULL;
   UPDATE "MealLog" SET "period" = 'MIDDAY'    WHERE "period" = 'LUNCH'           AND "eatenAt" IS NULL;
   UPDATE "MealLog" SET "period" = 'AFTERNOON' WHERE "period" = 'AFTERNOON_SNACK' AND "eatenAt" IS NULL;
   UPDATE "MealLog" SET "period" = 'EVENING'   WHERE "period" = 'DINNER'          AND "eatenAt" IS NULL;
   UPDATE "MealLog" SET "period" = 'SNACK'     WHERE "period" = 'SUPPER'          AND "eatenAt" IS NULL;
   COMMIT;
   ```
2. **Verify row counts and calorie totals after rollback**:
   ```sql
   SELECT COUNT(*) AS meal_rows, COALESCE(SUM("totalKcal"), 0) AS total_kcal FROM "MealLog";
   ```
3. **Clear cached dashboard stats** in Redis (`FLUSHDB` or bump `kcalio:v:dash:<userId>`).

---

## 4. Production `prisma migrate deploy` & Split-Subdomain Cookies

- **Baselining an existing database** (created earlier via `db push`):
  ```bash
  pnpm --dir server exec prisma migrate resolve --applied 0001_baseline
  pnpm --dir server db:migrate
  ```
- **Seeding separately** (never run automatically on every container boot):
  ```bash
  pnpm --dir server db:seed
  ```
- **Split client/API subdomains** (e.g. `https://app.example.com` and `https://api.example.com`):
  Set `COOKIE_DOMAIN=.example.com`, `COOKIE_SECURE=true`, and `COOKIE_SAME_SITE=lax` (or `none` if cross-site) on the server so the Next.js proxy on `app.example.com` can read `access_token` and `refresh_token` cookies. `IMAGE_PUBLIC_BASE_URL` is required in production when `STORAGE_DRIVER=local`.
