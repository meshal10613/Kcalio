# Kcalio — Your Calories, Under Control

Open-source personal Calorie, Body Architecture & Workout Tracking Dashboard tailored for daily Bangladeshi and home-cooked meals, portion gram adjustments, daily weight/height history, personalized workout splits with calorie burn counting, and cooking-oil richness tracking (`Light Jhol`, `Standard Home-Cooked`, `Rich Bhuna / Fatty Fish`).

## Project Structure

```text
Kcalio/
├── client/                         # Next.js 16 App Router Frontend (Port 3000)
│   ├── .env                        # Development client env
│   ├── .env.example                # Client env template
│   ├── .env.production             # Production client env
│   ├── Dockerfile                  # Multi-stage standalone Next.js runtime
│   ├── public/
│   │   ├── avatars/                # Curated 1:1 square preset avatars (ages 15–40: 15 men + 12 women installed; 13 remaining)
│   │   └── logo/                   # App icon (l.webp) and social share banner (logo.webp)
│   └── src/
│       ├── app/                    # App Router pages (auth, verify-otp, onboarding, dashboard, body, workouts, profile, admin)
│       ├── components/             # Auth, Onboarding wizard, Body Architecture, Workouts, Dashboard, Charts, shadcn/ui
│       ├── lib/                    # Env helpers, SSR API client, validation, BMI/BMR/workout nutrition utils
│       ├── store/                  # Redux Toolkit & RTK Query API slices (auth, meals, foods, metrics, workouts)
│       ├── types/                  # Domain-split TypeScript interfaces (enum, user, food, meal, metrics, workout, dashboard)
│       └── proxy.ts                # Next.js 16 request proxy for SSR auth & token refresh
│
├── server/                         # Fastify 5 + TypeScript REST API (Port 5000)
│   ├── .env                        # Development server env
│   ├── .env.example                # Server env template
│   ├── .env.production             # Production server env
│   ├── Dockerfile                  # Multi-stage Prisma migrator & bundled Fastify runtime
│   ├── prisma.config.ts            # Prisma 7 multi-file schema & seed config
│   ├── prisma/
│   │   └── schema/                 # Multi-file Prisma schema (schema, enum, user, account, session, food-item, meal-log, body-metric, workout)
│   ├── src/
│   │   ├── app.ts                  # Fastify app factory (buildApp)
│   │   ├── server.ts               # Server entrypoint & graceful shutdown
│   │   └── app/
│   │       ├── config/             # Zod-validated environment configuration
│   │       ├── cron/               # Daily cron maintenance scheduler (daily.cron.ts)
│   │       ├── generated/          # Prisma Client generated output
│   │       ├── lib/                # Prisma, Redis cache, JWT tokens, EJS emailer, nutrition math, errors
│   │       ├── modules/            # 6-file MVC modules (*.route, *.controller, *.service, *.validation, *.interface, *.constant)
│   │       ├── plugins/            # Security (Helmet/CORS/Cookie), Redis rate limiter, Swagger, Auth guards
│   │       ├── seed/               # Database seed entrypoint (seed.ts)
│   │       └── templates/          # EJS email templates (_header, _footer, otp-verification, password-reset, password-changed, welcome, daily-digest)
│   └── test/                       # Vitest unit & Fastify injection integration tests
│
├── docker-compose.yml              # Redis, Prisma migrator, Fastify server, and Next.js client
├── ARCHITECTURE.md                 # System design, caching, and authentication flow
├── API.md                          # REST API endpoint reference
├── CONTRIBUTING.md                 # Open-source contribution guide
├── CODE_OF_CONDUCT.md              # Contributor Covenant Code of Conduct
├── SECURITY.md                     # Security architecture and vulnerability reporting
└── CHANGELOG.md                    # Release notes
```

## Tech Stack

- **Frontend (`client/`)**: Next.js 16, React 19, TypeScript 6, Tailwind CSS v4, shadcn/ui (Radix), Redux Toolkit & RTK Query, Recharts, Zod.
- **Backend (`server/`)**: Fastify 5, TypeScript 6, Prisma 7 (`@prisma/adapter-pg`), PostgreSQL (external), Redis (`ioredis`), Zod (`fastify-type-provider-zod`), `jose` HS256 JWT dual-token cookies, `@fastify/helmet`, `@fastify/cors`, `@fastify/cookie`, `@fastify/rate-limit`, `@fastify/swagger` + Swagger UI, Resend, `esbuild`, Vitest.

## Prerequisites

- **Node.js** `>= 24`
- **pnpm** `>= 10`
- **PostgreSQL** (external local installation or managed instance reachable via `DATABASE_URL`)
- **Redis** (local installation or via `docker compose up -d redis`)

## Environment Setup

Both `client/` and `server/` include three environment files:

- `.env` — local development defaults
- `.env.example` — template for contributors and deployments
- `.env.production` — production configuration template

Key server variables (`server/.env`):

- `DATABASE_URL` — PostgreSQL connection string
- `REDIS_URL` — Redis connection string (e.g., `redis://localhost:6379`)
- `JWT_SECRET` — shared secret signing `access_token` (`type: "access"`) and `refresh_token` (`type: "refresh"`)
- `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` — administrator account credentials used by `seed.ts`

## Local Development

### 1. Start Redis (if not running locally)

```bash
docker compose up -d redis
```

### 2. Configure, Migrate, Seed, and Run `server/`

Make sure PostgreSQL is running and `server/.env` `DATABASE_URL` points to an existing or creatable database.

```bash
cd server
pnpm install
pnpm db:push
pnpm db:seed
pnpm dev
```

- API server: `http://localhost:5000`
- Health endpoint: `http://localhost:5000/api/v1/health`
- Interactive Swagger UI: `http://localhost:5000/docs`

### 3. Install and Run `client/`

```bash
cd client
pnpm install
pnpm dev
```

Open `http://localhost:3000` to register and verify via OTP, or sign in with the seeded administrator account configured in `server/.env` (`SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`, default `admin@kcalio.local` / `KcalioAdmin@2026`).

## Separate Docker Compose + Caddy Reverse Proxy

`server/` and `client/` each have their own standalone `docker-compose.yml` and `Caddyfile`:

- **`server/docker-compose.yml` + `server/Caddyfile`** (`redis`, `migrate`, `server`, `caddy-server` on ports `4080`/`4443`):
  ```bash
  cd server
  JWT_SECRET="replace-with-a-real-64-char-random-secret" \
  SEED_ADMIN_PASSWORD="StrongAdminPassword123!" \
  VAPID_PUBLIC_KEY="..." VAPID_PRIVATE_KEY="..." VAPID_SUBJECT="mailto:admin@yourdomain.com" \
  API_SITE_ADDRESS="api.yourdomain.com" \
  DATABASE_URL="postgresql://postgres:postgres@host.docker.internal:5432/calorie_dashboard_dev?schema=public" \
  docker compose up --build -d
  ```
- **`client/docker-compose.yml` + `client/Caddyfile`** (`client`, `caddy-client` on ports `80`/`443`):
  ```bash
  cd client
  JWT_SECRET="replace-with-a-real-64-char-random-secret" \
  CLIENT_SITE_ADDRESS="yourdomain.com" \
  NEXT_PUBLIC_APP_URL="https://yourdomain.com" \
  NEXT_PUBLIC_API_URL="https://api.yourdomain.com" \
  API_INTERNAL_URL="https://api.yourdomain.com" \
  docker compose up --build -d
  ```

## Verification Scripts

### Server (`cd server`)

```bash
pnpm db:generate
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

### Client (`cd client`)

```bash
pnpm typecheck
pnpm lint
pnpm build
pnpm test:e2e   # Runs Playwright E2E suite (client/e2e/kcalio.spec.ts)
```

## Documentation Index

- [Architecture Guide](./ARCHITECTURE.md)
- [API Reference](./API.md)
- [Migration & Rollback Runbook](./MIGRATIONS.md)
- [Contributing Guide](./CONTRIBUTING.md)
- [Security Policy](./SECURITY.md)
- [Code of Conduct](./CODE_OF_CONDUCT.md)
- [Changelog](./CHANGELOG.md)
