# Corporate Platform (foundation stage)

Premium corporate website plus private management platform: Next.js (App Router), Payload CMS, PostgreSQL,
TypeScript, Tailwind CSS v4. Read `CLAUDE.md` first; it governs all work.

**Current state:** engineering foundation only. No application code, no installed dependencies, nothing built or
tested. See `docs/DEVELOPMENT_LOG.md` for exactly what has and has not been verified.

## Documents
`docs/PROJECT_AUDIT.md` · `ARCHITECTURE.md` · `DATABASE_SCHEMA.md` · `USER_ROLES.md` · `DESIGN_SYSTEM.md` ·
`SECURITY.md` · `TESTING.md` · `DEPLOYMENT.md` · `DEVELOPMENT_LOG.md`

## Requirements (to verify on your machine)
Node.js ≥ 24.22.1, pnpm via Corepack, Git, Docker Desktop (WSL2 backend recommended on Windows 11).

## Initialise the environment (nothing below has been run yet)
```
corepack enable
corepack use pnpm@<verified-version>
copy .env.example .env      # fill in secrets; never commit .env
docker compose up -d postgres mailpit
```
Dependency installation and the first build happen in Gate 2 (see `docs/ARCHITECTURE.md` §6-7).
