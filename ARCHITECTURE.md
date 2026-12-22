# Architecture Guide

CalorieFlow is structured as a decoupled two-tier web application separating presentation (`client/`) from persistence, caching, authentication, and domain logic (`server/`).

## High-Level Request Flow

```text
Browser (:3000)
  ├── Page / SSR requests ──▶ Next.js client (proxy.ts + Server Components)
  │                              │  (forwards Cookie header over API_INTERNAL_URL)
  │                              ▼
  └── API / RTK Query ──────▶ Fastify server (:4000 /api/*)
                                 ├── Redis (rate limiting, cache, JWT revocation)
                                 └── PostgreSQL via Prisma 7 (users, refresh tokens, foods, meals)
```

## Backend Architecture (`server/`)

### Directory Layout

- `src/server.ts`: Boots the Fastify instance, binds to `HOST:PORT`, and handles graceful shutdown on `SIGINT`/`SIGTERM` (closing Fastify, Redis, and Prisma pool).
- `src/app.ts`: Composes the Fastify server (`buildApp`) with dependency injection for `prisma`, `cache`, and plugin flags so Vitest integration tests run cleanly in isolation.
- `src/app/config/env.ts`: Validates all environment variables with Zod on startup, loads `.env` / `.env.production`, and normalizes CORS/cookie settings.
- `src/app/plugins/`:
  - `security.ts`: Registers `@fastify/sensible`, `@fastify/helmet`, `@fastify/cors` (with `credentials: true`), `@fastify/cookie`, and cookie helpers.
  - `rate-limit.ts`: Registers `@fastify/rate-limit` backed by `ioredis` with `skipOnError: true` so temporary Redis outages degrade gracefully.
  - `swagger.ts`: Registers `@fastify/swagger` + `@fastify/swagger-ui` (`/docs`) driven directly by Zod schemas via `fastify-type-provider-zod`.
  - `auth.ts`: Provides `authenticate` and `requireRole` `preHandler` hooks.
- `src/app/modules/`: Feature-sliced modules (`auth`, `users`, `foods`, `meals`, `dashboard`, `health`), each containing:
  - `*.schemas.ts`: Zod request/response schemas and DTO types.
  - `*.service.ts`: Business logic, Prisma queries, and Redis caching/invalidation.
  - `*.routes.ts`: Fastify route registration bound to `FastifyPluginAsyncZod`.
- `src/app/generated/prisma/`: Generated Prisma 7 client compiled from multi-file schemas in `prisma/schema/`.
- `src/app/seed/seed.ts`: Idempotent database seeder for the demo user, 15 Bangladeshi food presets, and 7-day sample meal logs.
- `test/`: Unit and Fastify `app.inject()` integration tests outside `src/`.

### Authentication & Token Security

1. **Single Secret, Typed Claims**: Both access (`1h`) and refresh (`30d`) tokens are signed with `JWT_SECRET` using HS256 via `jose`, but carry explicit `type: "access"` and `type: "refresh"` claims. `verifyAccessToken` rejects refresh tokens and vice versa.
2. **HttpOnly Dual Cookies**: Browser clients store `access_token` and `refresh_token` in `HttpOnly`, `SameSite=Lax` cookies. API consumers can also send `Authorization: Bearer <access_token>`.
3. **Refresh Rotation & Reuse Detection**: `POST /api/auth/refresh` verifies the hashed `refresh_token` in PostgreSQL, marks it revoked, and issues a rotated pair. If an already-revoked refresh token is replayed, all active refresh tokens for that user are revoked in PostgreSQL and `kcalio:auth:revoked-before:<userId>` is written to Redis.
4. **Immediate Access Token Revocation**:
   - `POST /api/auth/logout` blacklists the token's `jti` in Redis until its `exp` timestamp.
   - Password changes/resets write `revoked-before` (`Date.now()`) to Redis and invalidate older tokens via `iatMs <= revokedBeforeMs`.

### Redis Caching Strategy

| Key Pattern | TTL | Populated By | Invalidated By |
| --- | --- | --- | --- |
| `kcalio:user:profile:<userId>` | 300s | `AuthService.login`, `AuthService.refresh`, `UsersService.getProfile` | `UsersService.updateProfile`, password change/reset |
| `kcalio:foods:list:<userId>` | 600s | `FoodsService.listFoods` | `FoodsService.upsertFood`, `FoodsService.deleteFood` |
| `kcalio:dashboard:stats:<userId>:<date>` | 300s | `DashboardService.getStats` | Meal create/update/delete, food preset upsert/delete, calorie goal update |
| `kcalio:auth:revoked-jti:<jti>` | Remaining JWT TTL | `AuthService.logout` | Automatic TTL expiry |
| `kcalio:auth:revoked-before:<userId>` | Access token TTL | Password change/reset, refresh reuse detection | Automatic TTL expiry |

Prefix invalidation uses non-blocking Redis `SCAN` (`scanStream`) rather than blocking `KEYS`.

### Multi-File Prisma Schema (`server/prisma/schema/`)

- `schema.prisma`: `generator client` (outputting to `../../src/app/generated/prisma`) and `datasource db` (`postgresql`).
- `enum.prisma`: `Role`, `MealPeriod`, `CookingStyle`.
- `user.prisma`: `User` model.
- `refresh-token.prisma`: `RefreshToken` model.
- `food-item.prisma`: `FoodItem` model.
- `meal-log.prisma`: `MealLog` model.

## Frontend Architecture (`client/`)

- **Zero Backend Dependencies**: `client/` contains no database driver, ORM, email SDK, or JWT signing secret.
- **SSR & Proxy Auth Guard (`src/proxy.ts` + `src/lib/server-api.ts`)**: Validates incoming cookies against Fastify `GET /api/users/profile` over `API_INTERNAL_URL`, silently invokes `POST /api/auth/refresh` when the access token has expired, forwards rotated `Set-Cookie` headers to the browser, and passes refreshed tokens to downstream Server Components via `x-refreshed-access-token`.
- **State & Caching (`src/store/`)**: Redux Toolkit (`userSlice`) + RTK Query (`baseApi`) with single-flight automatic re-authentication on `401` responses.
- **Domain Types (`src/types/`)**: Split cleanly across `enum.ts`, `user.ts`, `food.ts`, `meal.ts`, and `dashboard.ts`.
