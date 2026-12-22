# Changelog

All notable changes to CalorieFlow (Kcalio) will be documented in this file.

## [1.0.0] - 2026-12-22

### Changed
- Split the monolithic Next.js codebase into standalone `client/` (Next.js 16 App Router) and `server/` (Fastify 5 + TypeScript) applications.
- Replaced Next.js API routes and NextAuth with a modular Fastify REST API (`server/src/app/modules/`), OpenAPI/Swagger documentation (`/docs`), and Redis-backed caching and rate limiting (`ioredis`).
- Reorganized `server/` into `src/app.ts`, `src/server.ts`, `src/app/*` (`config`, `generated`, `lib`, `modules`, `plugins`, `seed`), multi-file Prisma schema under `server/prisma/schema/`, and external `server/test/`.
- Consolidated JWT signing configuration into a single `JWT_SECRET` with strict `type: "access"` and `type: "refresh"` JWT claim validation.
- Split frontend TypeScript definitions into domain files under `client/src/types/` (`enum.ts`, `user.ts`, `food.ts`, `meal.ts`, `dashboard.ts`).
- Configured extensionless TypeScript imports across both `client/` and `server/` (bundled via `esbuild` for production server builds).
- Configured `.env`, `.env.example`, and `.env.production` for both `client/` and `server/`.
- Updated `docker-compose.yml` to run `redis`, `migrate`, `server`, and `client` against an external PostgreSQL instance.
