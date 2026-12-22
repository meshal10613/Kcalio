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
| `POST` | `/api/auth/login` | Public | 20 / min | Authenticate with `{ email, password }`; sets `access_token` and `refresh_token` HttpOnly cookies and returns `{ authenticated: true, user }`. |
| `POST` | `/api/auth/refresh` | Cookie (`refresh_token`) | 40 / min | Rotates refresh token, detects token reuse, and sets fresh dual cookies. |
| `GET` | `/api/auth/refresh?redirect=/dashboard` | Cookie (`refresh_token`) | Global | Silent browser redirect refresh to `CLIENT_URL` target path. |
| `POST` | `/api/auth/logout` | Optional cookies | Global | Revokes DB refresh token, blacklists active `access_token` `jti` in Redis, and clears auth cookies. |
| `POST` | `/api/auth/forgot-password` | Public | 10 / min | Generates 30-minute reset token and sends email via Resend (returns `devPreviewUrl` in non-production when Resend key is a placeholder). |
| `POST` | `/api/auth/reset-password` | Public | 10 / min | Validates `{ token, password, confirmPassword }`, updates password hash, and revokes existing sessions. |

## Users (`/api/users`)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/users/profile` | Required | Returns `{ user }` (`UserProfile`). Cached in Redis. |
| `PATCH` | `/api/users/profile` | Required | Updates `{ name, dailyCalorieGoal, avatarUrl? }`; invalidates profile and dashboard caches. |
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
| `GET` | `/api/dashboard/stats?date=YYYY-MM-DD` | Required | Returns daily totals, previous day total, remaining kcal, goal percentage, meal-period subtotals, macro estimates, stacked meal-period chart rows, category percentages, and 7-day trend. Cached in Redis. |
