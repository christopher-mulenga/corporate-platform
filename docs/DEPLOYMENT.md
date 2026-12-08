# Deployment

**Status:** deployment design (**Planned**). Dockerfile, Compose file and CI workflow exist but have **not been built,
run or validated** (no Docker or network in the authoring sandbox beyond YAML/JSON syntax parsing).

## 1. Environments

| Env | Purpose | Infra |
|---|---|---|
| Development | Local Windows 11 (repo in WSL2 recommended) | `pnpm dev` on host; Docker Compose for Postgres + Mailpit; media on disk |
| Staging | Production-like verification | same container image, managed Postgres (separate DB), S3 bucket, SMTP, Cloudflare |
| Production | Public platform | container(s) behind Cloudflare, managed Postgres with PITR, S3-compatible bucket |

Shared hosting is not supported (needs a long-running Node process, migrations, outbound services).

## 2. Topology

Cloudflare (DNS, TLS, WAF, rate rules, caching of static assets/media, optional Access for `/admin`) → Next.js standalone
container (non-root, `/api/health` healthcheck) → managed PostgreSQL (TLS) · S3-compatible bucket (R2 candidate) · SMTP ·
Sentry. Hosting for the container and the Postgres provider are open decisions (D-OPEN-3).

## 3. Configuration

Env vars per `.env.example`, injected by the platform's secret store; never baked into images. Build-time args are
non-secret only. `APP_ENV` distinguishes environments. Staging must not reuse production secrets or data.

## 4. Release pipeline (target)

1. PR → CI: typecheck, lint, format, unit, integration (with migrations), build, e2e, audit, image build. (`ci.yml`)
2. Merge to `main` → build image tagged with commit SHA → push to registry.
3. Deploy to **staging**; run migrations (`migrate` Docker target) as a one-off job; smoke + e2e against staging.
4. Manual approval → production: backup/snapshot → migrate job → roll new container → health check → smoke test.
5. Deployment is blocked if any critical check fails. **No deploy job exists yet**; adding it is Gate 12.

## 5. Migrations on deploy

Run before the new app version serves traffic. Use backwards-compatible (expand/contract) migrations so the previous
app version still works during rollout and rollback. Never auto-run destructive migrations without backup.

## 6. Health checks

`GET /api/health`: liveness (process up) and readiness (database reachable) [Planned, not implemented]. Container
`HEALTHCHECK` already references it. Must not leak versions or config.

## 7. Rollback

Application: redeploy previous image tag. Database: prefer forward-fix; `migrate:down` only where tested; otherwise
restore from backup/PITR. Media: bucket versioning allows object recovery. Rehearse on staging before launch (Gate 12).

## 8. Backups and recovery (summary; full procedure in `BACKUP_AND_RECOVERY.md`, Gate 12)

Managed Postgres PITR + daily logical dump (`pg_dump`) to a separate account/bucket; bucket versioning and cross-
location replication for media; restore drills on staging with recorded timings; document RPO/RTO once agreed.

## 9. Monitoring and logging

Sentry (or equivalent) for errors, structured logs to stdout with request IDs and no PII, uptime check on `/api/health`,
Cloudflare analytics. All **Unverified** until credentials exist.

## 10. Local initialisation (Windows 11 + Claude Code)

```
git init -b main                         # only if not already a repo and approved
corepack enable
corepack use pnpm@<verified-version>     # writes packageManager into package.json
copy .env.example .env                   # then edit values; generate PAYLOAD_SECRET and IP_HASH_SECRET
docker compose up -d postgres mailpit
docker compose ps                        # expect postgres "healthy"
```
Dependencies are installed at Gate 2 following `docs/ARCHITECTURE.md` §6-7. Nothing above has been run.

## 11. Outstanding

Hosting decision; registry; domain/DNS; Cloudflare plan; SMTP; S3 provider; SHA-pinned Actions; deploy workflow;
`BACKUP_AND_RECOVERY.md`; `API_DOCUMENTATION.md`.
