# Changelog

All notable changes to Kcalio will be documented in this file.

## [1.0.0] - 2026-12-22

### Changed
- Rebranded the application to **Kcalio** with square icon (`/logo/l.webp`) and social share metadata banner (`/logo/logo.webp`).
- Split the monolithic Next.js codebase into standalone `client/` (Next.js 16 App Router) and `server/` (Fastify 5 + TypeScript) applications.
- Replaced Next.js API routes and NextAuth with a modular Fastify REST API (`server/src/app/modules/`), OpenAPI/Swagger documentation (`/docs`), and Redis-backed caching and rate limiting (`ioredis`).
- Reorganized `server/` modules into strict 6-file structure (`*.route.ts`, `*.controller.ts`, `*.service.ts`, `*.validation.ts`, `*.interface.ts`, `*.constant.ts`) across `auth`, `users`, `foods`, `meals`, `dashboard`, `metrics`, `workouts`, and `health`.
- Added daily body weight & height tracking (`BodyMetricLog`, `/api/metrics`) with `7d`, `30d`, `90d`, and `all` history views, trajectory charts, and a responsive **Human Architecture & Metabolic Model** SVG visualizer on `/dashboard/body`.
- Added personalized workout split management and daily animated workout checklists (`WorkoutExercise`, `DailyWorkoutLog`, `/api/workouts`, `/dashboard/workouts`) supporting presets & custom splits (`Chest Day`, `Leg Day`, `Full Body`, etc.), inline sets/reps controls, animated exercise figures, and completion checkmarks that sync calorie burn directly into `/api/dashboard/stats`.
- Replaced inline HTML emails with `.ejs` templates under `server/src/app/templates/` (`_header`, `_footer`, `otp-verification`, `password-reset`, `password-changed`, `welcome`, `daily-digest`) and added `POST /api/auth/send-otp` and `POST /api/auth/reset-password-otp`.
- Added a daily `node-cron` maintenance job (`server/src/app/cron/daily.cron.ts`, default `0 0 * * *`) to purge expired `Session` rows and clear expired OTP/reset secrets.
- Separated sensitive credentials (`password`, `otp`, `otpExpiresIn`, `resetToken`, `resetTokenExpiry`) into a dedicated 1-to-1 `Account` model and renamed `RefreshToken` to `Session`.
- Migrated all Prisma primary keys from `cuid()` to `uuid()`, added `UserStatus` (`PENDING`, `ACTIVE`, `BLOCKED`, default `PENDING`), and removed `avatarUrl` from `User`.
- Added self-service account registration (`POST /api/auth/register`) with OTP activation (`POST /api/auth/verify-otp`), status-aware login (`PENDING` -> OTP challenge, `BLOCKED` -> blocked error), max-3 active `Session` enforcement with modal override (`forceReplaceSessions`), and Admin user status management (`GET /api/users`, `PATCH /api/users/:id/status`) that deletes all user sessions on status change.
- Added a skippable multi-step `/onboarding` wizard with international phone input (`react-phone-number-input`, Bangladesh `+880` default), body metrics, calorie calculation, and animated BMI & BMR summary.
- Consolidated JWT signing configuration into a single `JWT_SECRET` with strict `type: "access"` and `type: "refresh"` JWT claim validation.
- Split frontend TypeScript definitions into domain files under `client/src/types/` (`enum.ts`, `user.ts`, `food.ts`, `meal.ts`, `metrics.ts`, `workout.ts`, `dashboard.ts`).
- Configured extensionless TypeScript imports across both `client/` and `server/` (bundled via `esbuild` for production server builds).
- Configured `.env`, `.env.example`, and `.env.production` for both `client/` and `server/`.
- Updated `docker-compose.yml` to run `redis`, `migrate`, `server`, and `client` against an external PostgreSQL instance.
