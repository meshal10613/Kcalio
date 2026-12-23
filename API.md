# REST API Reference

Base URL (local development): `http://localhost:4000/api`  
Interactive OpenAPI / Swagger UI: `http://localhost:4000/docs`

All protected routes accept either the `access_token` HttpOnly cookie or an `Authorization: Bearer <token>` header. Validation and domain errors return a standardized JSON envelope:

```json
{
  "error": "Human-readable error message",
  "code": "ERROR_CODE"
}
```

## Health

### `GET /api/health`

Checks PostgreSQL (`SELECT 1`) and Redis (`PING`) readiness. Returns `200` when both are healthy or `503` when degraded.

## Authentication (`/api/auth`)

| Method | Path | Auth | Rate Limit | Description |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | 15 / min | Creates a `PENDING` user + `Account`, sends 6-digit activation OTP via `otp-verification.ejs`. |
| `POST` | `/api/auth/verify-otp` | Public | 10 / min | Verifies `{ email, otp, forceReplaceSessions? }`, activates user (`ACTIVE`), sends `welcome.ejs`, enforces max 3 sessions, and sets cookies. |
| `POST` | `/api/auth/login` | Public | 20 / min | Authenticate with `{ email, password, forceReplaceSessions? }`; checks `BLOCKED`/`PENDING` status and max 3 active sessions (`409 SESSION_LIMIT_REACHED`). |
| `POST` | `/api/auth/refresh` | Cookie (`refresh_token`) | 40 / min | Rotates `Session` refresh token, detects token reuse, and sets fresh dual cookies. |
| `GET` | `/api/auth/refresh?redirect=/dashboard` | Cookie (`refresh_token`) | Global | Silent browser redirect refresh to `CLIENT_URL` target path. |
| `POST` | `/api/auth/logout` | Optional cookies | Global | Revokes `Session` token, blacklists active `access_token` `jti` in Redis, and clears auth cookies. |
| `POST` | `/api/auth/forgot-password` | Public | 10 / min | Generates 30-minute reset token + 6-digit backup OTP on `Account` and renders `password-reset.ejs` via Resend (returns `devPreviewUrl` in non-production when Resend key is a placeholder). |
| `POST` | `/api/auth/send-otp` | Public | 10 / min | Generates a 6-digit 15-minute OTP on `Account` and renders `otp-verification.ejs` (returns `devPreviewOtp` in non-production when Resend key is a placeholder). |
| `POST` | `/api/auth/reset-password` | Public | 10 / min | Validates `{ token, password, confirmPassword }`, updates `Account.password`, revokes active `Session` records, and dispatches `password-changed.ejs`. |
| `POST` | `/api/auth/reset-password-otp` | Public | 10 / min | Validates `{ email, otp, password, confirmPassword }`, updates `Account.password`, revokes active `Session` records, and dispatches `password-changed.ejs`. |

## Users (`/api/users`)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/users` | Admin (`ADMIN`) | Lists all users with status (`PENDING`/`ACTIVE`/`BLOCKED`) and active session counts (no `Account` secrets). |
| `PATCH` | `/api/users/:id/status` | Admin (`ADMIN`) | Updates user status (`PENDING`, `ACTIVE`, `BLOCKED`) and deletes all active `Session` records + revokes cached access tokens. |
| `GET` | `/api/users/profile` | Required | Returns `{ user }` (`UserProfile`, with computed `age`, `status`, `needsOnboarding`, `phoneNumber`, `dateOfBirth`, `height`, `weight`, `gender`) without exposing `Account` fields. Cached in Redis. |
| `PATCH` | `/api/users/profile` | Required | Updates `{ name, dailyCalorieGoal, phoneNumber?, dateOfBirth?, height?, weight?, gender?, avatar? }`; `avatar` is strictly allowlisted to preset gender-matched avatar IDs (ages 15–40: `man-01..man-15`, `woman-01..woman-12` — uploads/URLs rejected); invalidates profile and dashboard caches. |
| `POST` | `/api/users/change-password` | Required | Completes forced password update (`mustChangePassword`) and rotates tokens. |
| `POST` | `/api/users/change-password-voluntary` | Required | Verifies `currentPassword`, updates password, revokes prior sessions, and issues fresh cookies. |

## Foods (`/api/foods`)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/foods` | Required | Returns `{ foods }` ordered by category and name. Cached in Redis. |
| `POST` | `/api/foods` | Required | Upserts a personal food preset (`name`, `category`, `kcalPer100g`, `proteinPer100g`, `carbsPer100g`, `fatPer100g`, `defaultCookingStyle`). Returns `201 { food }`. |
| `DELETE` | `/api/foods/:id` | Required | Deletes a user-owned food preset and invalidates caches. |

## Meals (`/api/meals`)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/meals` | Required | Lists meal logs for `?date=YYYY-MM-DD` (defaults to today) or `?from=YYYY-MM-DD&to=YYYY-MM-DD`. |
| `POST` | `/api/meals` | Required | Creates a meal log entry and calculates `totalKcal` server-side using the cooking-style multiplier (`LIGHT_JHOL` `0.88x`, `STANDARD` `1.0x`, `RICH_BHUNA` `1.22x`). Returns `201 { meal }`. |
| `PATCH` | `/api/meals/:id` | Required | Updates an owned meal entry, recalculates `totalKcal`, and invalidates dashboard caches. |
| `DELETE` | `/api/meals/:id` | Required | Deletes an owned meal entry and invalidates dashboard caches. |

## Dashboard (`/api/dashboard`)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/dashboard/stats?date=YYYY-MM-DD` | Required | Returns daily totals, `caloriesBurnedToday`, `netKcal`, `remainingAfterWorkouts`, previous day total, goal percentage, meal-period subtotals, macro estimates, stacked meal-period chart rows, category percentages, and 7-day intake/burn trend. Cached in Redis. |

## Body Metrics (`/api/metrics`)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/metrics?range=7d\|30d\|90d\|all` | Required | Lists chronological `BodyMetricLog` entries and period summary (`latestWeight`, `latestHeight`, `weightChange`, `heightChange`, `latestBmi`, `latestBmr`, `minWeight`, `maxWeight`). Cached in Redis. |
| `PUT` | `/api/metrics` | Required | Upserts daily `{ date, weight, height, notes? }`, computes BMI & BMR server-side, and syncs `User` profile weight/height when logging the latest date. |
| `DELETE` | `/api/metrics/:id` | Required | Deletes an owned body measurement entry by UUID. |

## Workouts (`/api/workouts`)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/workouts/exercises` | Required | Returns the user's personalized workout exercise library (auto-provisions starter exercises across splits on first visit). |
| `POST` | `/api/workouts/exercises` | Required | Upserts a custom workout preset (`name`, `split`, `customSplitName?`, `targetMuscle`, `defaultSets`, `defaultReps`, `kcalPerSet`, `animationKey`). |
| `DELETE` | `/api/workouts/exercises/:id` | Required | Removes a workout exercise preset from the user's library. |
| `GET` | `/api/workouts/logs?date=YYYY-MM-DD` | Required | Lists scheduled/completed daily workouts and burn summary (`totalPlannedKcal`, `totalBurnedKcal`, `completedCount`, `totalCount`). |
| `POST` | `/api/workouts/logs` | Required | Adds a workout log item for a given day with server-calculated `caloriesBurned`. |
| `POST` | `/api/workouts/logs/add-split` | Required | Adds all matching exercises from a chosen split (`CHEST_DAY`, `LEG_DAY`, `FULL_BODY`, `CUSTOM`, etc.) to a calendar date. |
| `PATCH` | `/api/workouts/logs/:id` | Required | Updates sets/reps/burn rate or toggles completion checkmark (`completed`), recalculating burned calories and invalidating dashboard stats. |
| `DELETE` | `/api/workouts/logs/:id` | Required | Removes a workout entry from the day's checklist. |
