# Contributing to CalorieFlow

Thank you for helping improve CalorieFlow! We welcome bug reports, feature proposals, documentation improvements, and pull requests.

## Code of Conduct

All contributors and maintainers are expected to follow our [Code of Conduct](./CODE_OF_CONDUCT.md).

## Development Workflow

1. Fork the repository and create a branch from `main` (e.g., `feat/food-search` or `fix/meal-date-filter`).
2. Follow the split repository layout:
   - Frontend UI, Redux Toolkit slices, and Next.js routing live under `client/`.
   - Backend Fastify routes, services, Zod schemas, Prisma schema files, and tests live under `server/`.
3. Keep TypeScript imports extensionless (do not append `.js` or `.ts` extensions to relative or alias imports).
4. Place new `client/` interfaces and types in domain-specific files under `client/src/types/` rather than a single monolithic `index.ts`.
5. Place new `server/` Prisma models inside `server/prisma/schema/*.prisma` and tests inside `server/test/`.
6. Ensure all checks pass before opening a pull request:

```bash
# Server checks
cd server
pnpm db:generate
pnpm typecheck
pnpm lint
pnpm test
pnpm build

# Client checks
cd ../client
pnpm typecheck
pnpm lint
pnpm build
```

## Pull Request Guidelines

- Keep pull requests focused on a single concern.
- Update root documentation (`README.md`, `API.md`, `ARCHITECTURE.md`, `CHANGELOG.md`) when changing endpoints, environment variables, or architecture.
- Add or update Vitest tests in `server/test/` for any backend domain logic or route changes.
- Never commit `.env` or `.env.production` secrets; only update `.env.example` when introducing new variables.
