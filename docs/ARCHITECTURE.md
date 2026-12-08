# Architecture

**Document status:** foundation draft, 2026-12-07. **Nothing in this repository has been installed, built or run.**
Everything below is a *decision* or *plan* unless explicitly marked **Verified**. Tags: **[D]** decided,
**[S]** supported by a source consulted on 2026-12-07 (listed in section 10), **[R]** recalled from prior knowledge and
unverified, **[P]** pending owner decision, **[X]** executed and verified in this repo (currently none).

## 1. Goals and constraints

A single deployable (modular monolith) providing a public corporate website and a private management platform sharing
one data model. Constraints: TypeScript end to end; Windows 11 development; PostgreSQL; S3-compatible media storage;
Cloudflare edge; no shared hosting; engineering quality over speed.

## 2. System context

```
Visitor ──HTTPS──> Cloudflare (WAF, rate rules, CDN, Turnstile) ──> Next.js app (Node container)
Staff   ──HTTPS──> Cloudflare (optionally Access/Zero Trust for /admin) ──┘      │
                                                                                 ├─> PostgreSQL (managed)
                                                                                 ├─> S3-compatible bucket (media)
                                                                                 ├─> SMTP provider (email)
                                                                                 └─> Sentry (errors)
```

One Next.js process serves: public site (Server Components), Payload admin (`/admin`), Payload REST (`/api/*`), custom
route handlers (`/api/health`, enquiry submission). GraphQL is disabled unless a requirement appears [D].

## 3. Layering and module boundaries [D]

| Layer | Location | Responsibility | May import |
|---|---|---|---|
| Presentation | `src/app`, `src/components` | Render, collect input | application (module public APIs), UI libs |
| Application | `src/modules/*/service.ts`, server actions, route handlers | Use cases, authz, transactions, audit | domain, repository, integrations |
| Domain | `src/modules/*/domain` | Rules, state machines, Zod schemas | nothing external |
| Data access | `src/modules/*/repository.ts`, `src/collections` | Payload Local API / SQL | payload, domain types |
| Integration | `src/integrations/*` | Email, storage, Turnstile, monitoring | SDKs, `lib` |
| Infrastructure | `src/lib`, `src/payload.config.ts`, `src/proxy.ts` | Env, logging, errors, rate limiting | anything below |

Enforcement: ESLint `no-restricted-imports` overrides in `eslint.config.mjs` (domain purity; presentation may not import
`payload` or repositories). **Unverified** until ESLint runs in Gate 2.

Modules: `enquiries`, `clients`, `content` (pages, navigation, reusable sections), `services`, `projects`, `blog`,
`media`, `seo`, `audit`, `users` (roles, permissions, sessions), `settings`, `dashboard`. Each: `domain/`, `service.ts`,
`repository.ts`, `access.ts`, `index.ts` (public API), `README.md`, co-located tests.

## 4. Proposed folder structure

```
corporate-platform/
├─ CLAUDE.md                  permanent rules
├─ docs/                      architecture, schema, security, testing, deployment, log
├─ docker/postgres/           dev postgres config + init scripts
├─ .github/                   CI workflow, dependabot
├─ scripts/                   CLI tools (admin bootstrap, seed/unseed) [Planned]
├─ src/
│  ├─ app/
│  │  ├─ (site)/              public website (Tailwind lives here only)
│  │  ├─ (payload)/           Payload admin + API route files (generated/maintained per Payload docs)
│  │  ├─ api/health/          health endpoint (liveness/readiness)
│  │  ├─ robots.ts, sitemap.ts
│  ├─ modules/<module>/       domain · service · repository · access · index
│  ├─ collections/            thin Payload collection configs
│  ├─ globals/                SiteSettings, Navigation
│  ├─ access/                 permission matrix + Payload access helpers
│  ├─ hooks/                  shared Payload hooks (audit, revalidate, slug)
│  ├─ components/{ui,site,admin,shared}
│  ├─ design/tokens.css       design tokens
│  ├─ integrations/{email,storage,turnstile,monitoring}
│  ├─ lib/                    env, logger, errors, rate-limit, ip-hash
│  ├─ migrations/             Payload/Drizzle migrations (immutable once merged)
│  ├─ payload.config.ts, proxy.ts
└─ tests/{unit,integration,e2e,a11y,load,fixtures}
```

Placeholders (`.gitkeep`) mark folders; **no application code exists yet**. `src/app/(payload)` files are created in
Gate 2 following the Payload installation guide for the installed version [R: file set varies by version].

## 5. Key architectural decisions (ADR summary)

| ID | Decision | Status |
|---|---|---|
| ADR-001 | Modular monolith on Next.js App Router + Payload 3.x; no microservices | [D] |
| ADR-002 | **Payload admin is the administration platform** (customised branding, nav, dashboard widgets, custom views), not a second bespoke admin. Alternative: bespoke `/admin` app. Reason: far less code/attack surface; Payload already provides auth, access control, drafts, uploads. Trade-off: admin IA is constrained to Payload extension points. | [D] needs owner confirmation [P] |
| ADR-003 | Payload 3.x **stable** (3.94.x); not v4 beta | [D][S] |
| ADR-004 | Next.js 16 line, ≥16.4.5 (Active LTS with Nov 2026 security fixes) and within Payload's declared peer range | [D][S] range to confirm via `pnpm view` |
| ADR-005 | Node.js 24 LTS | [D][S] |
| ADR-006 | pnpm as sole package manager | [D] (Payload documents pnpm as preferred) [S] |
| ADR-007 | PostgreSQL 17, `idType: 'uuid'` chosen **before the first migration** (switching later is a data migration) | [D] option name [R] |
| ADR-008 | Schema changes by migration only; `push` disabled in every environment | [D] |
| ADR-009 | Tailwind CSS v4 CSS-first; Tailwind scoped to `(site)` | [D][S] |
| ADR-010 | Single `role` per user; permission matrix in version-controlled code, not DB tables | [D] runtime-editable permissions: [P] |
| ADR-011 | Audit log: dedicated append-only collection; DB-level hardening in Gate 9 | [D] |
| ADR-012 | Enquiry notes = collection; assignment = field on enquiry; timeline derived from audit log + notes | [D] |
| ADR-013 | Media: local disk in dev; S3-compatible (R2) in staging/prod via `@payloadcms/storage-s3` | [D] |
| ADR-014 | Email via SMTP (`@payloadcms/email-nodemailer`); Mailpit locally | [D] |
| ADR-015 | Spam/rate limiting: honeypot + time trap + Turnstile + app-level Postgres-backed limiter + Cloudflare rules. No Redis initially | [D] |
| ADR-016 | Sitemap/robots via Next `sitemap.ts`/`robots.ts` reading Payload; SEO fields via `@payloadcms/plugin-seo`; redirects via `@payloadcms/plugin-redirects` | [D] plugin fit [R] |
| ADR-017 | Search = indexed Postgres queries via Payload; add Postgres full-text/`pg_trgm` only if measured need | [D] |
| ADR-018 | Cache: ISR + on-demand revalidation from Payload `afterChange` hooks; `cacheComponents` off | [D][S] |
| ADR-019 | Scheduled publishing via Payload drafts `schedulePublish` + jobs runner | [D] [R] |
| ADR-020 | Payload telemetry disabled; GraphQL disabled | [D] option names [R] |

## 6. Dependency plan (declared nothing yet; installed at Gate 2 with versions resolved then)

Version policy: resolve with `pnpm add <pkg>@latest` only after the compatibility check in section 7; Payload packages
share one exact version.

**Runtime:** `next`, `react`, `react-dom` (versions per Next peer), `payload`, `@payloadcms/next`,
`@payloadcms/ui`, `@payloadcms/db-postgres`, `@payloadcms/richtext-lexical`, `@payloadcms/storage-s3`,
`@payloadcms/email-nodemailer`, `@payloadcms/plugin-seo`, `@payloadcms/plugin-redirects`, `graphql` (Payload peer),
`sharp`, `zod`, `tailwindcss`, `@tailwindcss/postcss`, `tailwind-merge`, `clsx`, `class-variance-authority`,
`lucide-react`, `motion`, `@sentry/nextjs` (compat to verify), `cross-env`.
**Deferred until needed (justify first):** structured logger (Payload already bundles `pino`), charting library for
dashboard, `otplib` for TOTP (see C6), date library.
**Dev/test:** `typescript`, `eslint`, `eslint-config-next`, `eslint-config-prettier`, `prettier`,
`prettier-plugin-tailwindcss`, `vitest`, `@vitejs/plugin-react`, `vite-tsconfig-paths`, `jsdom`,
`@testing-library/{react,jest-dom,user-event}`, `@playwright/test`, `@axe-core/playwright`, `@lhci/cli`, `tsx`,
`@types/node`, `@types/react`, `@types/react-dom`. k6 runs as a binary/Docker image, not an npm dependency.
**shadcn/ui:** components copied in via CLI at Gate 3. Current shadcn offers Radix or Base UI primitives: choose and
record at Gate 3 [P-minor].

## 7. Architectural verification (Task 4): compatibility and conflicts

### 7.1 Compatibility matrix

| Pair | Finding | Status |
|---|---|---|
| Payload latest 3.x | v3.94.2 released 2026-11-24 (GitHub releases) | [S] |
| Payload 4 | exists as beta (docs "beta" requires Node 24.15+, Next 16.4.0+, TypeScript 6.0.3+) | [S] → not adopted |
| Payload 3 ↔ Next.js | Docs list supported ranges: 15.2.9+ (15.2.x), 15.3.9+, 15.4.11+, and 16.2.6+ (a repo commit raised the 16.x floor to 16.2.6 to avoid CVE-affected versions). Payload shipped Next 16 support in v3.73 | [S] |
| Next.js chosen | 16.4.5 is the patched Active-LTS release from the Nov 3 2026 security release; satisfies `>=16.2.6 <17` as seen in the peer range of an earlier commit | [S]; **current** peer range of the chosen Payload version MUST be re-read via `pnpm view @payloadcms/next@<ver> peerDependencies` |
| Payload ↔ Node | Two doc snapshots disagree: stable docs `^22.23.4 \|\| >=24.22.1`; v4-beta docs `24.15.0+`. Node 24 satisfies the stable snapshot only if ≥24.22.1 | [S] conflicting → `engines` set to `>=24.22.1`; confirm at install |
| Payload ↔ TypeScript | v4 beta requires ≥6.0.3; a 3.90.2 release note mentions a TypeScript 6 fix. v3 stable requirement not confirmed | [S] partial → decide at Gate 2 (TS 6.x, fallback 5.9.x) and confirm `typescript-eslint` support |
| `@payloadcms/db-postgres` | Official adapter, built on Drizzle; install guide lists Postgres as supported; same version as `payload` | [S] |
| Tailwind v4 ↔ shadcn/ui | shadcn documents Tailwind v4 + React 19 support | [S] |
| Tailwind v4 config | CSS-first, no `tailwind.config.js` | [S] |
| Sentry ↔ Next 16 ↔ Payload | not checked | [R] → verify Gate 9 |
| `@payloadcms/storage-s3` with R2 | not checked | [R] → verify Gate 5 (needs credentials for full verification) |

### 7.2 Conflicts and risks identified (resolve at the stated gate)

| ID | Conflict / risk | Mitigation / decision | Gate |
|---|---|---|---|
| C1 | Payload supports only specific Next ranges; a "latest Next" install can break admin | Install Next from within the declared range; assert via `pnpm view` before install; Dependabot groups Payload packages | 2 |
| C2 | Next 16 builds/dev with Turbopack by default; Payload's compatibility with it is **not verified** | Try default; if admin or build fails, document and switch to webpack (`--webpack`) | 2 |
| C3 | Payload documents `cacheComponents` as not fully compatible | Not enabled; use ISR + on-demand revalidation | 4 |
| C4 | Tailwind preflight can restyle Payload admin | Tailwind imported only in `(site)` layout | 3 |
| C5 | Directive asks for `/admin` with "own information architecture" while using Payload | ADR-002: customise Payload admin; confirm with owner | now |
| C6 | **MFA:** I did not find evidence in this research that Payload core ships TOTP MFA. Directive requires MFA for privileged accounts "where supported" | Options: (a) Cloudflare Access (Zero Trust + IdP MFA) in front of `/admin`, lowest risk; (b) custom TOTP via Payload auth strategy/hooks with vetted library, secrets encrypted at rest, recovery codes (security-sensitive custom code); (c) evaluate community plugins. Recommendation: (a) first, (b) later if needed. **Owner decision** | 6 |
| C7 | Append-only audit enforced only in Payload access can be bypassed by anyone with DB write access | Gate 9: separate migration/owner DB role vs runtime role denied UPDATE/DELETE on audit table + trigger | 9 |
| C8 | In-memory rate limiting fails across instances | Postgres-backed counters + Cloudflare edge rules; Redis only if measured | 4/9 |
| C9 | `idType` cannot be cheaply changed later | UUID decided now, set before first migration | 5 |
| C10 | Dev `push` causes schema drift from migrations | `push: false` everywhere; migrations from day one | 5 |
| C11 | `next build` may query the DB during static generation, breaking Docker builds without a DB | Make DB-backed pages dynamic/ISR-on-demand or build against CI Postgres; test in Docker | 2/12 |
| C12 | Scheduled publish needs a job runner; multiple instances risk duplicates | Use Payload jobs with locking; run single worker/cron; verify | 5 |
| C13 | Windows 11: file watchers, path length, CRLF, shell syntax | Repo in WSL2 recommended; `.gitattributes` LF; `cross-env`; Docker Desktop (WSL2 backend) | 1/2 |
| C14 | `sharp` native binaries on Alpine/musl | Debian slim image in Dockerfile | 2 |
| C15 | Managed Postgres must support PG 17, PITR backups, TLS, `pg_trgm` | Choose provider against checklist | 12 |
| C16 | Payload first-user screen is open when no users exist: takeover risk on a public host | Bootstrap CLI before exposure; block `/admin` at edge until done | 6 |
| C17 | Payload exposes REST for every collection; recent releases adjusted default-access behaviour | Mandatory explicit access on all ops + automated test; read release notes at every upgrade | 5 |
| C18 | Custom `docker-compose` Postgres config overrides networking defaults | `listen_addresses` set explicitly in conf | 2 |
| C19 | MinIO's official community image distribution status was not verified; local S3 emulator choice open | Dev uses disk; choose emulator only if needed | 5 |
| C20 | GitHub Action tags in CI are unverified majors | Verify and pin SHAs | 12 |

### 7.3 Area-by-area verification summary

- **Authentication architecture:** Payload auth collection (`users`), HTTP-only cookie sessions, built-in lockout
  options [R], explicit RBAC from code. Gap: MFA (C6). First-admin takeover (C16).
- **Migration strategy:** Payload migrations (`migrate:create`, `migrate`, `migrate:down`, `migrate:status`) [S],
  `push` off, migrations run as a separate release step (`migrate` Docker target) before new app containers start.
- **Storage architecture:** media in S3-compatible bucket; DB holds metadata only; sharp for resizing; allow-listed hosts.
- **Testing architecture:** Vitest projects `unit` (jsdom) and `integration` (node + real Postgres test DB), Playwright
  (E2E + axe), Lighthouse CI, k6; authorisation matrix tests generated from the permission matrix.
- **Production deployment requirements:** Node ≥ Payload's minimum, standalone Next output, non-root container,
  health endpoint, migrations step, secrets via env, Postgres major match, S3 bucket, SMTP, Cloudflare.

**Verdict: the foundation is architecturally coherent on paper. No conflict found that blocks starting Gate 1/2.
C5 and C6 need owner decisions before Gate 6; C1, C2, C11 can only be proven by installing and building (Gate 2).**

## 8. ADR template

`ID · Title · Status · Context · Decision · Alternatives · Consequences · Date`. Add new ADRs to section 5.

## 9. Open decisions (owner)

1. **D-OPEN-1 (C5):** confirm Payload admin as the administration platform (ADR-002).
2. **D-OPEN-2 (C6):** MFA approach (Cloudflare Access vs custom TOTP vs plugin).
3. **D-OPEN-3:** hosting target for the Node container (VPS, container PaaS, other) and managed PostgreSQL provider.
4. **D-OPEN-4:** runtime-editable permissions required, or code-defined matrix sufficient (ADR-010)?
5. **D-OPEN-5:** data-protection retention periods and applicable law/jurisdiction for enquiry/client data.
6. **D-OPEN-6:** local S3 emulator needed or disk-only dev acceptable (C19).
7. **D-OPEN-7:** transactional email provider (SMTP credentials).
8. **D-OPEN-8:** brand inputs (name, tagline, colours, logo, contact, socials) and typefaces.
9. **D-OPEN-9:** privacy policy / terms content source; cookie/analytics policy (analytics tooling not selected).
10. **D-OPEN-10:** languages/locales (single language assumed; i18n is costly to retrofit).

## 10. Sources consulted (2026-12-07)

Payload GitHub releases page (v3.94.2); Payload installation docs (stable, v3 and beta/v4 snapshots); Payload commit
raising Next.js 16 floor to 16.2.6; Payload "New in Payload" release roundup (Next 16 support v3.73); Next.js
November 2026 security release (16.4.5 Active LTS, 15.5.29 Maintenance LTS); shadcn/ui Tailwind v4 docs; Tailwind v4
announcement. Items tagged [R] were **not** checked against a source.
