# syntax=docker/dockerfile:1.7

FROM node:24-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN apk add --no-cache libc6-compat openssl \
  && corepack enable \
  && corepack prepare pnpm@10.27.0 --activate

# -----------------------------------------------------------------------------
# 1. Full dependencies (including Prisma CLI, esbuild & TypeScript)
# -----------------------------------------------------------------------------
FROM base AS deps
WORKDIR /app

COPY package.json pnpm-lock.yaml ./
COPY prisma ./prisma
COPY prisma.config.ts ./

RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
  pnpm install --frozen-lockfile

# -----------------------------------------------------------------------------
# 2. Generate Prisma Client & build bundled Fastify server
# -----------------------------------------------------------------------------
FROM base AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/src/app/generated ./src/app/generated
COPY . .

RUN pnpm db:generate && pnpm build

# -----------------------------------------------------------------------------
# 3. Database migration runner (seed separately via pnpm db:seed)
# -----------------------------------------------------------------------------
FROM builder AS migrator
WORKDIR /app
CMD ["pnpm", "db:migrate"]

# -----------------------------------------------------------------------------
# 4. Production dependencies only
# -----------------------------------------------------------------------------
FROM base AS prod-deps
WORKDIR /app

COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
  pnpm install --prod --frozen-lockfile --ignore-scripts

# -----------------------------------------------------------------------------
# 5. Minimal non-root Fastify runtime
# -----------------------------------------------------------------------------
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=5000

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 fastify

COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=builder --chown=fastify:nodejs /app/dist ./dist
COPY --from=builder --chown=fastify:nodejs /app/package.json ./package.json

USER fastify

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:5000/api/v1/health').then((r)=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "dist/server.js"]
