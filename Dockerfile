# Relm original -> Render free web service (512MB) + Neon free Postgres (pgvector)
# Build context = relm repo root (~/workspace/relm-trial), this file copied to its root at deploy time.
FROM node:20-bookworm-slim AS build
RUN corepack enable && corepack prepare pnpm@9.1.1 --activate
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY common/package.json common/
COPY server/package.json server/
COPY client/package.json client/
RUN pnpm install --frozen-lockfile || pnpm install
COPY . .
RUN pnpm --filter relm-common build || true
RUN pnpm --filter relm-server build
RUN pnpm --filter relm-client build

FROM node:20-bookworm-slim
RUN corepack enable && corepack prepare pnpm@9.1.1 --activate
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app /app
RUN mkdir -p server/data/assets server/data/tmp
# Render injects PORT; DATABASE_URL comes from Neon (sslmode=require)
CMD ["sh","-c","cd server && TMP_DIR=data/tmp ASSETS_DIR=data/assets node dist/server.js"]
