# REST API Reference

Base URL (local development): `http://localhost:5000/api/v1`  
Interactive OpenAPI / Swagger UI: `http://localhost:5000/docs`

All protected routes accept either the `access_token` HttpOnly cookie or an `Authorization: Bearer <token>` header. Validation and domain errors return a standardized JSON envelope:

```json
{
  "error": "Human-readable error message",
  "code": "ERROR_CODE"
}
```

## Health

### `GET /api/v1/health`

Checks PostgreSQL (`SELECT 1`) and Redis (`PING`) readiness. Returns `200` when both are healthy or `503` when degraded.

## Authentication (`/api/v1/auth`)

| Method | Path | Auth | Rate Limit | Description |
| --- | --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public | 15 / min | Creates a `PENDING` user + `Account`, sends 6-digit activation OTP via `otp-verification.ejs`. |
| `POST` | `/api/v1/auth/verify-otp` | Public | 10 / min | Verifies `{ email, otp, forceReplaceSessions? }`, activates user (`ACTIVE`), sends `welcome.ejs`, enforces max 3 sessions, and sets cookies. |
| `POST` | `/api/v1/auth/login` | Public | 20 / min | Authenticate with `{ email, password, forceReplaceSessions? }`; checks `BLOCKED`/`PENDING` status and max 3 active sessions (`409 SESSION_LIMIT_REACHED`). |
| `POST` | `/api/v1/auth/refresh` | Cookie (`refresh_token`) | 40 / min | Rotates `Session` refresh token, detects token reuse, and sets fresh dual cookies. |
| `GET` | `/api/v1/auth/refresh?redirect=/dashboard` | Cookie (`refresh_token`) | Global | Silent browser redirect refresh to `CLIENT_URL` target path. |
| `POST` | `/api/v1/auth/logout` | Optional cookies | Global | Revokes `Session` token, blacklists active `access_token` `jti` in Redis, and clears auth cookies. |
| `POST` | `/api/v1/auth/forgot-password` | Public | 10 / min | Generates 30-minute reset token + 6-digit backup OTP on `Account` and renders `password-reset.ejs` via Resend (returns `devPreviewUrl` in non-production when Resend key is a placeholder). |
| `POST` | `/api/v1/auth/send-otp` | Public | 10 / min | Generates a 6-digit 15-minute OTP on `Account` and renders `otp-verification.ejs` (returns `devPreviewOtp` in non-production when Resend key is a placeholder). |
| `POST` | `/api/v1/auth/reset-password` | Public | 10 / min | Validates `{ token, password, confirmPassword }`, updates `Account.password`, revokes active `Session` records, and dispatches `password-changed.ejs`. |
| `POST` | `/api/v1/auth/reset-password-otp` | Public | 10 / min | Validates `{ email, otp, password, confirmPassword }`, updates `Account.password`, revokes active `Session` records, and dispatches `password-changed.ejs`. |

## Users (`/api/v1/users`)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/users` | Admin (`ADMIN`) | Lists all users with status (`PENDING`/`ACTIVE`/`BLOCKED`) and active session counts (no `Account` secrets). |
| `PATCH` | `/api/v1/users/:id/status` | Admin (`ADMIN`) | Updates user status (`PENDING`, `ACTIVE`, `BLOCKED`) and deletes all active `Session` records + revokes cached access tokens. |
| `GET` | `/api/v1/users/profile` | Required | Returns `{ user }` (`UserProfile`, with computed `age`, `status`, `needsOnboarding`, `phoneNumber`, `dateOfBirth`, `height`, `weight`, `gender`) without exposing `Account` fields. Cached in Redis. |
| `PATCH` | `/api/v1/users/profile` | Required | Updates `{ name, dailyCalorieGoal, phoneNumber?, dateOfBirth?, height?, weight?, gender?, avatar? }`; `avatar` is strictly allowlisted to preset gender-matched avatar IDs (ages 15–40: `man-01..man-15`, `woman-01..woman-12` — uploads/URLs rejected); invalidates profile and dashboard caches. |
| `POST` | `/api/v1/users/change-password` | Required | Completes forced password update (`mustChangePassword`) and rotates tokens. |
| `POST` | `/api/v1/users/change-password-voluntary` | Required | Verifies `currentPassword`, updates password, revokes prior sessions, and issues fresh cookies. |

## Foods & Food Requests (`/api/v1/foods`, `/api/v1/food-requests`, `/api/v1/admin/foods`, `/api/v1/admin/food-requests`)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/foods?search&category&cursor&limit` | Required | Paginated global active food catalog (`{ foods, nextCursor }`). |
| `POST` | `/api/v1/food-requests` | Required | Submits a food request (multipart, optional image, max 5 pending per user, duplicate-checked). |
| `GET` | `/api/v1/food-requests/mine` | Required | Lists the current user's food requests with status and `rejectionReason`. |
| `POST` | `/api/v1/admin/foods` | Admin (`ADMIN`) | Creates a global food item (multipart with required image). |
| `PATCH` | `/api/v1/admin/foods/:id` | Admin (`ADMIN`) | Updates a global food item (multipart). |
| `DELETE` | `/api/v1/admin/foods/:id` | Admin (`ADMIN`) | Archives a global food item (`isActive = false`). |
| `GET` | `/api/v1/admin/food-requests?status&cursor&limit` | Admin (`ADMIN`) | Lists food requests by status (`PENDING`, `APPROVED`, `REJECTED`). |
| `POST` | `/api/v1/admin/food-requests/:id/approve` | Admin (`ADMIN`) | Transactional `PENDING`-guarded approval publishing to global `FoodItem` and notifying requester (`409` on double-review). |
| `POST` | `/api/v1/admin/food-requests/:id/reject` | Admin (`ADMIN`) | Transactional `PENDING`-guarded rejection with required `rejectionReason` and requester notification. |

## Meals (`/api/v1/meals`)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/meals/slots` | Public | Returns the canonical 8-slot daily schedule (`MIDNIGHT_SNACK` through `SUPPER`, 3-hour ranges). |
| `GET` | `/api/v1/meals` | Required | Lists meal logs for `?date=YYYY-MM-DD` (defaults to today in `User.timezone`) or `?from=YYYY-MM-DD&to=YYYY-MM-DD`. |
| `POST` | `/api/v1/meals` | Required | Logs `{ foodItemId, grams, cookingStyle, slot?, eatenAt?, date? }`. Server reads nutrition from `FoodItem`, snapshots kcal/macros, and derives date/slot from `eatenAt` in `User.timezone`. |
| `PATCH` | `/api/v1/meals/:id` | Required | Updates an owned meal entry, recalculates `totalKcal` and macro snapshots, and invalidates dashboard caches. |
| `DELETE` | `/api/v1/meals/:id` | Required | Deletes an owned meal entry and invalidates dashboard caches. |

## Notifications & Web Push (`/api/v1/notifications`, `/api/v1/push`)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/push/public-key` | Required | Returns the VAPID public key (`{ publicKey }`). |
| `POST` | `/api/v1/push/subscriptions` | Required | Registers a browser push subscription (HTTPS known push service endpoints only). |
| `DELETE` | `/api/v1/push/subscriptions` | Required | Unregisters a device push subscription (used on logout). |
| `GET` | `/api/v1/notifications?cursor&limit` | Required | Lists paginated in-app notifications and `unreadCount`. |
| `PATCH` | `/api/v1/notifications/:id/read` | Required | Marks a single notification as read. |
| `POST` | `/api/v1/notifications/read-all` | Required | Marks all notifications for the current user as read. |

## Dashboard (`/api/v1/dashboard`)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/dashboard/stats?date=YYYY-MM-DD` | Required | Returns daily totals, `caloriesBurnedToday`, `netKcal`, `remainingAfterWorkouts`, previous day total, goal percentage, meal-period subtotals, macro estimates, stacked meal-period chart rows, category percentages, and 7-day intake/burn trend. Cached in Redis. |

## Body Metrics (`/api/v1/metrics`)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/metrics?range=7d\|30d\|90d\|all` | Required | Lists chronological `BodyMetricLog` entries and period summary (`latestWeight`, `latestHeight`, `weightChange`, `heightChange`, `latestBmi`, `latestBmr`, `minWeight`, `maxWeight`). Cached in Redis. |
| `PUT` | `/api/v1/metrics` | Required | Upserts daily `{ date, weight, height, notes? }`, computes BMI & BMR server-side, and syncs `User` profile weight/height when logging the latest date. |
| `DELETE` | `/api/v1/metrics/:id` | Required | Deletes an owned body measurement entry by UUID. |

## Workouts (`/api/v1/workouts`)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/workouts/exercises` | Required | Returns the user's personalized workout exercise library (auto-provisions starter exercises across splits on first visit). |
| `POST` | `/api/v1/workouts/exercises` | Required | Upserts a custom workout preset (`name`, `split`, `customSplitName?`, `targetMuscle`, `defaultSets`, `defaultReps`, `kcalPerSet`, `animationKey`). |
| `DELETE` | `/api/v1/workouts/exercises/:id` | Required | Removes a workout exercise preset from the user's library. |
| `GET` | `/api/v1/workouts/logs?date=YYYY-MM-DD` | Required | Lists scheduled/completed daily workouts and burn summary (`totalPlannedKcal`, `totalBurnedKcal`, `completedCount`, `totalCount`). |
| `POST` | `/api/v1/workouts/logs` | Required | Adds a workout log item for a given day with server-calculated `caloriesBurned`. |
| `POST` | `/api/v1/workouts/logs/add-split` | Required | Adds all matching exercises from a chosen split (`CHEST_DAY`, `LEG_DAY`, `FULL_BODY`, `CUSTOM`, etc.) to a calendar date. |
| `PATCH` | `/api/v1/workouts/logs/:id` | Required | Updates sets/reps/burn rate or toggles completion checkmark (`completed`), recalculating burned calories and invalidating dashboard stats. |
| `DELETE` | `/api/v1/workouts/logs/:id` | Required | Removes a workout entry from the day's checklist. |
