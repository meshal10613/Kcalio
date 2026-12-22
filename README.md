# CalorieFlow (Kcalio)

Open-source personal Calorie & Nutrition Dashboard tailored for daily Bangladeshi and home-cooked meals, portion gram adjustments, and cooking-oil richness tracking (`Light Jhol`, `Standard Home-Cooked`, `Rich Bhuna / Fatty Fish`).

## Project Structure

```text
Kcalio/
├── client/                         # Next.js 16 App Router Frontend (Port 3000)
│   ├── .env                        # Development client env
│   ├── .env.example                # Client env template
│   ├── .env.production             # Production client env
│   ├── Dockerfile                  # Multi-stage standalone Next.js runtime
│   └── src/
│       ├── app/                    # App Router pages & health endpoint
│       ├── components/             # Auth, Dashboard, Charts, Simulator, shadcn/ui
│       ├── lib/                    # Env helpers, SSR API client, validation, utils
│       ├── store/                  # Redux Toolkit & RTK Query API slices
│       ├── types/                  # Domain-split TypeScript interfaces (enum, user, food, meal, dashboard)
│       └── proxy.ts                # Next.js 16 request proxy for SSR auth & token refresh
│
├── server/                         # Fastify 5 + TypeScript REST API (Port 4000)
│   ├── .env                        # Development server env
│   ├── .env.example                # Server env template
│   ├── .env.production             # Production server env
│   ├── Dockerfile                  # Multi-stage Prisma migrator & bundled Fastify runtime
│   ├── prisma.config.ts            # Prisma 7 multi-file schema & seed config
│   ├── prisma/
│   │   └── schema/                 # Multi-file Prisma schema (schema, enum, user, refresh-token, food-item, meal-log)
│   ├── src/
│   │   ├── app.ts                  # Fastify app factory (buildApp)
│   │   ├── server.ts               # Server entrypoint & graceful shutdown
│   │   └── app/
│   │       ├── config/             # Zod-validated environment configuration
│   │       ├── generated/          # Prisma Client generated output
│   │       ├── lib/                # Prisma, Redis cache, JWT tokens, email, nutrition math, errors
│   │       ├── modules/            # Feature modules (auth, dashboard, foods, health, meals, users)
│   │       ├── plugins/            # Security (Helmet/CORS/Cookie), Redis rate limiter, Swagger, Auth guards
│   │       └── seed/               # Database seed entrypoint (seed.ts)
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

- API server: `http://localhost:4000`
- Health endpoint: `http://localhost:4000/api/health`
- Interactive Swagger UI: `http://localhost:4000/docs`

### 3. Install and Run `client/`

```bash
cd client
pnpm install
pnpm dev
```

Open `http://localhost:3000` and sign in with the seeded account:

- **Email**: `user@calorieflow.local`
- **Password**: `CalorieFlow@2026`

## Docker Compose (External PostgreSQL)

PostgreSQL is intentionally **not** bundled in `docker-compose.yml` so you can connect to your host PostgreSQL or a managed cloud database. By default, `docker-compose.yml` connects to `host.docker.internal:5432` (override by exporting `DATABASE_URL`).

```bash
# Example with custom external database URL
DATABASE_URL="postgresql://postgres:postgres@host.docker.internal:5432/calorie_dashboard_dev?schema=public" docker compose up --build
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
```

## Documentation Index

- [Architecture Guide](./ARCHITECTURE.md)
- [API Reference](./API.md)
- [Contributing Guide](./CONTRIBUTING.md)
- [Security Policy](./SECURITY.md)
- [Code of Conduct](./CODE_OF_CONDUCT.md)
- [Changelog](./CHANGELOG.md)
