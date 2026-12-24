# Architecture Guide

Kcalio is structured as a decoupled two-tier web application separating presentation (`client/`) from persistence, caching, authentication, and domain logic (`server/`).

## High-Level Request Flow

```text
Browser (:3000)
  ├── Page / SSR requests ──▶ Next.js client (proxy.ts + Server Components)
  │                              │  (forwards Cookie header over API_INTERNAL_URL)
  │                              ▼
  └── API / RTK Query ──────▶ Fastify server (:5000 /api/v1/*)
                                 ├── Redis (rate limiting, cache, JWT revocation)
                                 └── PostgreSQL via Prisma 7 (users, accounts, sessions, foods, meals, metrics, workouts)
```

## Backend Architecture (`server/`)

### Directory Layout

- `src/server.ts`: Boots the Fastify instance, registers the daily `node-cron` maintenance task, binds to `HOST:PORT`, and handles graceful shutdown on `SIGINT`/`SIGTERM` (stopping the cron task and closing Fastify, Redis, and Prisma pool).
- `src/app.ts`: Composes the Fastify server (`buildApp`) with dependency injection for `prisma`, `cache`, and plugin flags so Vitest integration tests run cleanly in isolation.
- `src/app/config/env.ts`: Validates all environment variables (including `CRON_ENABLED`, `CRON_DAILY_SCHEDULE`, `CRON_TIMEZONE`) with Zod on startup, loads `.env` / `.env.production`, and normalizes CORS/cookie settings.
- `src/app/cron/daily.cron.ts`: Registers a daily `node-cron` job (default `"0 0 * * *"`, once per day) that purges expired/stale `Session` records and clears expired OTP and reset tokens on `Account`.
- `src/app/templates/`: Branded `.ejs` email templates (`_header.ejs`, `_footer.ejs`, `otp-verification.ejs`, `password-reset.ejs`, `password-changed.ejs`, `welcome.ejs`, `daily-digest.ejs`) rendered by `src/app/lib/email.ts` and copied into `dist/templates/` during build.
- `src/app/plugins/`:
  - `security.ts`: Registers `@fastify/sensible`, `@fastify/helmet`, `@fastify/cors` (with `credentials: true`), `@fastify/cookie`, and cookie helpers.
  - `rate-limit.ts`: Registers `@fastify/rate-limit` backed by `ioredis` (`enableOfflineQueue: false`) with `skipOnError: true` so temporary Redis outages degrade gracefully.
  - `swagger.ts`: Registers `@fastify/swagger` + `@fastify/swagger-ui` (`/docs`) driven directly by Zod schemas via `fastify-type-provider-zod`.
  - `auth.ts`: Provides `authenticate` and `requireRole` `preHandler` hooks.
- `src/app/modules/`: Feature-sliced 6-file modules (`auth`, `users`, `foods`, `meals`, `dashboard`, `metrics`, `workouts`, `health`), where every module contains strictly:
  - `*.constant.ts`: Module constants, rate-limit thresholds, limits, and domain messages.
  - `*.interface.ts`: TypeScript DTOs, body/query/param types, and service contracts.
  - `*.validation.ts`: Zod request/response schemas and DTO validators.
  - `*.service.ts`: Business logic, Prisma queries, and Redis caching/invalidation.
  - `*.controller.ts`: Fastify request handlers delegating to services and managing cookies/status codes.
  - `*.route.ts`: Fastify route registration bound to `FastifyPluginAsyncZod` and Swagger metadata.
- `src/app/generated/prisma/`: Generated Prisma 7 client compiled from multi-file schemas in `prisma/schema/`.
- `src/app/seed/seed.ts`: Idempotent database seeder for the administrator account, 15 Bangladeshi food presets, 12 starter workout exercises, 7-day sample meal/body-metric history, and sample workouts.
- `test/`: Unit and Fastify `app.inject()` integration tests outside `src/`.

### Authentication & Token Security

1. **Single Secret, Typed Claims**: Both access (`1h`) and refresh (`30d`) tokens are signed with `JWT_SECRET` using HS256 via `jose`, but carry explicit `type: "access"` and `type: "refresh"` claims. `verifyAccessToken` rejects refresh tokens and vice versa.
2. **HttpOnly Dual Cookies**: Browser clients store `access_token` and `refresh_token` in `HttpOnly`, `SameSite=Lax` cookies. API consumers can also send `Authorization: Bearer <access_token>`.
3. **Registration, `UserStatus` & 3-Session Enforcement**:
   - Newly registered users start with `status: PENDING` and receive a 6-digit OTP (`otp-verification.ejs`). Calling `POST /api/v1/auth/verify-otp` activates the account (`status: ACTIVE`) and dispatches `welcome.ejs`.
   - `BLOCKED` users are rejected on login/refresh (`403 ACCOUNT_BLOCKED`), while `PENDING` users receive a fresh OTP on login (`403 OTP_REQUIRED`).
   - Users are limited to at most **3 active sessions**. Logging in when 3 active sessions already exist returns `409 SESSION_LIMIT_REACHED`, prompting the client confirmation modal (`forceReplaceSessions: true` deletes all 3 prior sessions and invalidates prior access tokens via Redis `revokedBefore`).
   - Administrators (`Role.ADMIN`) can list users (`GET /api/v1/users`) and change any user's status (`PATCH /api/v1/users/:id/status`), which immediately deletes all of that user's `Session` rows and invalidates cached tokens/profile.
4. **Isolated `Account` Secrets Model**: Credentials and recovery secrets (`password`, `mustChangePassword`, `otp`, `otpExpiresIn`, `resetToken`, `resetTokenExpiry`) live exclusively in a 1-to-1 `Account` model linked to `User`, so queries returning `User` profiles never expose secrets to `client/`.
5. **Immediate Access Token Revocation**:
   - `POST /api/v1/auth/logout` blacklists the token's `jti` in Redis until its `exp` timestamp.
   - Password changes/resets write `revoked-before` (`Date.now()`) to Redis and invalidate older tokens via `iatMs <= revokedBeforeMs`.

### Redis Caching Strategy

| Key Pattern | TTL | Populated By | Invalidated By |
| --- | --- | --- | --- |
| `kcalio:user:profile:<userId>` | 300s | `AuthService.login`, `AuthService.refresh`, `UsersService.getProfile` | `UsersService.updateProfile`, password change/reset |
| `kcalio:foods:list:<userId>` | 600s | `FoodsService.listFoods` | `FoodsService.upsertFood`, `FoodsService.deleteFood` |
| `kcalio:dashboard:stats:<userId>:<date>` | 300s | `DashboardService.getStats` | Meal/workout log create/update/delete, food preset upsert/delete, profile update |
| `kcalio:metrics:<userId>:<range>` | 300s | `MetricsService.listHistory` | Daily metric upsert/delete, `UsersService.updateProfile` |
| `kcalio:workouts:lib:<userId>` | 300s | `WorkoutsService.listExercises` | Workout exercise preset upsert/delete |
| `kcalio:auth:revoked-jti:<jti>` | Remaining JWT TTL | `AuthService.logout` | Automatic TTL expiry |
| `kcalio:auth:revoked-before:<userId>` | Access token TTL | Password change/reset, refresh reuse detection | Automatic TTL expiry |

Prefix invalidation uses non-blocking Redis `SCAN` (`scanStream`) rather than blocking `KEYS`.

### Multi-File Prisma Schema (`server/prisma/schema/`)

- `schema.prisma`: `generator client` (outputting to `../../src/app/generated/prisma`) and `datasource db` (`postgresql`).
- `enum.prisma`: `Role`, `UserStatus` (`PENDING`, `ACTIVE`, `BLOCKED`), `Gender`, `MealPeriod`, `CookingStyle`, `WorkoutSplit`.
- `user.prisma`: UUID primary key (`@default(uuid())`) and `User` profile model (`name`, `email`, `role`, `status`, `phoneNumber`, `dateOfBirth`, `height`, `weight`, `gender`, `avatar`, `dailyCalorieGoal`). Age is computed server-side from `dateOfBirth`, and `avatar` only accepts preset gender-matched avatar IDs from `client/public/avatars/` (no arbitrary image uploads).
- `account.prisma`: 1-to-1 `Account` model holding authentication secrets (`password`, `mustChangePassword`, `otp`, `otpExpiresIn`, `resetToken`, `resetTokenExpiry`).
- `session.prisma`: `Session` model for hashed refresh tokens, user-agent/IP metadata, revocation, and expiration (max 3 active sessions per user).
- `food-item.prisma`: `FoodItem` model (UUID).
- `meal-log.prisma`: `MealLog` model (UUID).
- `body-metric.prisma`: `BodyMetricLog` model (UUID) with unique `(userId, date)` daily weigh-in & stature snapshots (`weight`, `height`, `bmi`, `bmr`, `notes`).
- `workout.prisma`: `WorkoutExercise` (personal/starter split exercise library) and `DailyWorkoutLog` (daily sets, reps, `caloriesBurned`, `completed` checkmarks).

## Frontend Architecture (`client/`)

- **Zero Backend Dependencies**: `client/` contains no database driver, ORM, email SDK, or JWT signing secret.
- **Onboarding & Phone Input**: Post-OTP onboarding (`/onboarding`) captures required international phone number (`react-phone-number-input`, default Bangladesh `+880`), gender, date of birth, height, weight, and recommended daily calorie goal, concluding with animated BMI & BMR insights—or users may skip directly to `/dashboard`.
- **Body Architecture & History (`/dashboard/body`)**: Interactive biomechanical SVG human model dynamically proportioned by height, weight, age, gender, BMI, and BMR paired with daily weight/height logging and `7d`/`30d`/`90d`/`all` historical trend analytics.
- **Animated Workouts Studio (`/dashboard/workouts`)**: Personalized split builder (`CHEST_DAY`, `BACK_DAY`, `LEG_DAY`, `FULL_BODY`, `CUSTOM`, etc.) with GPU-composited exercise figure animations, inline sets/reps controls, and checkmark toggles that tally burned calories directly into `/dashboard`.
- **SSR & Proxy Auth Guard (`src/proxy.ts` + `src/lib/server-api.ts`)**: Validates incoming cookies against Fastify `GET /api/v1/users/profile` over `API_INTERNAL_URL`, silently invokes `POST /api/v1/auth/refresh` when the access token has expired, forwards rotated `Set-Cookie` headers to the browser, and passes refreshed tokens to downstream Server Components via `x-refreshed-access-token`.
- **State & Caching (`src/store/`)**: Redux Toolkit (`userSlice`) + RTK Query (`baseApi`) with single-flight automatic re-authentication on `401` responses.
- **Domain Types (`src/types/`)**: Split cleanly across `enum.ts`, `user.ts`, `food.ts`, `meal.ts`, `metrics.ts`, `workout.ts`, and `dashboard.ts`.
