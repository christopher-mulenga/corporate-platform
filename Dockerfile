# syntax=docker/dockerfile:1
# Foundation-stage Dockerfile. NOT yet built or run. Verify in Gate 2 / Gate 12.
# Debian slim (glibc) is used instead of Alpine so that sharp's prebuilt binaries work without extra tooling.
# Confirm the node:24 image tag exists and satisfies Payload's Node requirement (>=24.22.1) before first build.

ARG NODE_VERSION=24

# ---- deps ---------------------------------------------------------------------
FROM node:${NODE_VERSION}-bookworm-slim AS deps
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml .npmrc ./
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

# ---- build --------------------------------------------------------------------
FROM node:${NODE_VERSION}-bookworm-slim AS build
WORKDIR /app
RUN corepack enable
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
# Build-time values are NON-SECRET placeholders. Real secrets are injected at runtime only.
# OPEN RISK R-11: if `next build` needs a live database for static generation, this stage must be
# changed (force-dynamic DB pages, or build against a CI Postgres service). Resolve at Gate 2.
ARG APP_ENV=production
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
ENV APP_ENV=${APP_ENV} NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL}
RUN pnpm build

# ---- runtime ------------------------------------------------------------------
FROM node:${NODE_VERSION}-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN groupadd --system --gid 1001 app && useradd --system --uid 1001 --gid app app
COPY --from=build --chown=app:app /app/public ./public
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]

# ---- migrate (one-off release step; run BEFORE starting the new app version) -------
# Contains full dependencies and Payload CLI. Never run as a long-lived service.
FROM build AS migrate
ENV NODE_ENV=production
CMD ["pnpm", "payload", "migrate"]
