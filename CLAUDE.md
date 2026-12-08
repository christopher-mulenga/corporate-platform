# CLAUDE.md: Permanent Engineering Rules

This file is loaded at the start of every session. It overrides convenience, speed and habit. Detailed
reasoning lives in `docs/`; if this file and a doc disagree, this file wins and the doc must be fixed.

Project: premium corporate website + private management platform (Next.js + Payload CMS + PostgreSQL).
Owner: the project owner (non-routine decisions are escalated, see section 14).

---

## 0. Status vocabulary (use these words precisely)

| Term | Meaning |
|---|---|
| **Decided** | Architectural decision recorded in `docs/ARCHITECTURE.md`. Not evidence that anything works. |
| **Implemented** | Code exists. Says nothing about whether it works. |
| **Verified** | A command or test was actually executed in this repo, and its output was inspected. Must cite the evidence (section 1). |
| **Unverified** | Implemented or configured but not executed, or depends on credentials/services we lack. |
| **Pending decision** | Needs the owner. Do not silently pick. |

Never write "done", "working", "tested" or "passing" for something that is not **Verified**.

---

## 1. Honesty rules: no fake functionality, no unverified claims (NON-NEGOTIABLE)

1. Do not claim a build, test, lint, type-check, migration, deployment or integration succeeded unless you ran
   it in this session and read the output. Quote the command and the result (exit code, pass/fail counts).
2. If something could not be run (missing credentials, no network, tool not installed), say so explicitly and mark
   it **Unverified** in `docs/DEVELOPMENT_LOG.md`. Never fill the gap with "should work".
3. No fake functionality: no buttons that do nothing, no forms that don't persist, no hardcoded statistics, no mock
   data presented as real, no `// TODO` inside code that is reported as complete, no stub functions in production
   modules, no commented-out features, no silently swallowed errors.
4. Seed/demo data is allowed only for development/tests, must be clearly marked (`isSeedData`/naming convention),
   must be removable by one documented command, and must never be created in staging/production.
5. Never invent company facts: certifications, awards, testimonials, clients, addresses, phone numbers, statistics,
   history, team members. Use clearly labelled placeholders sourced from the Site Settings global.
6. Never suppress a failing test, lint rule, or TypeScript error to make a gate pass. Fix the cause. Any
   unavoidable suppression needs an inline justification and a log entry.
7. Do not report a gate complete while any critical/high defect is open (section 9).
8. Documentation describes only what exists. Planned items are labelled **Planned**.
9. When a version, API or option is recalled from memory rather than checked against official docs/installed
   package, label it **Unverified** and verify before depending on it.
10. Report failures plainly. A truthful "this gate failed" is correct; a flattering summary is a defect.

---

## 2. Technology stack (selected; versions verified at install time)

| Concern | Choice |
|---|---|
| Language | TypeScript (strict). Node.js 24 LTS (`.nvmrc`; `engines` in package.json) |
| Framework | Next.js, App Router, patched LTS line (16.4.5 or later patch; never below 16.2.6) |
| CMS / admin / auth | Payload CMS **3.x stable** (target 3.94.x). **Do not adopt Payload 4 beta.** |
| Database | PostgreSQL 17 via `@payloadcms/db-postgres` (Drizzle), `idType: 'uuid'`, migrations only |
| UI | React, Tailwind CSS v4 (CSS-first, no `tailwind.config`), shadcn/ui, Lucide, Motion |
| Validation | Zod (all external input: forms, env, webhooks, query strings) |
| Testing | Vitest, React Testing Library, Playwright, axe-core, Lighthouse CI, k6 |
| Package manager | **pnpm** (consistent; never mix npm/yarn; commit `pnpm-lock.yaml`) |
| Infra | Docker, Cloudflare, managed PostgreSQL, S3-compatible storage, GitHub Actions, Sentry (or equivalent) |

Version rules:
- Before adding or upgrading any dependency, verify current stable version and compatibility from official docs or
  `pnpm view <pkg> version peerDependencies`. No blind installs.
- `payload` and every `@payloadcms/*` package MUST be the exact same version.
- Payload's supported Next.js range is authoritative (`pnpm view @payloadcms/next@<ver> peerDependencies`). Never
  use a Next.js version outside it. Do not enable Next `cacheComponents` (Payload documents incomplete support).
- Every new dependency needs a one-line justification in `docs/ARCHITECTURE.md` section 6. Prefer platform
  features and existing dependencies. No Go/Rust/microservices without a measured requirement and owner approval.
- Pin exact versions via the lockfile; use `pnpm install --frozen-lockfile` in CI and Docker.

---

## 3. Software architecture

**Modular monolith.** One deployable. Logical modules with explicit boundaries.

Layers (dependency direction is strictly downward):

1. **Presentation**: `src/app/**`, `src/components/**`. Renders, collects input. No business rules, no DB access.
2. **Application**: `src/modules/<m>/service.ts`, server actions, route handlers. Orchestrates use cases,
   transactions, authorisation checks, audit calls.
3. **Domain / business logic**: `src/modules/<m>/domain/**`. Pure TypeScript: rules, state machines, Zod
   schemas. Imports no framework, CMS, React or I/O.
4. **Data access**: `src/modules/<m>/repository.ts` (and `src/collections/**`). The ONLY place the Payload
   Local API is called (besides `payload.config.ts` and Payload hooks).
5. **Integration**: `src/integrations/**` (email, storage, Turnstile, monitoring). Behind interfaces; swappable and
   mockable.
6. **Infrastructure**: `src/lib/**`, `payload.config.ts`, `src/proxy.ts`, Docker/CI. Env, logging, errors, rate limiting.

Rules:
- Server Components by default. `"use client"` only for real browser interactivity; keep client islands small.
- Each module exposes a public API through its `index.ts`. Do not import another module's internals.
- Module contract: single responsibility; typed inputs/outputs; Zod validation at the boundary; typed errors; tests;
  short `README` (responsibility, dependencies, public API).
- Public routes, admin routes and API handlers are separate. Public code never imports privileged operations.
- Consistent error strategy: domain errors are typed (`AppError` subclasses with `code`, `httpStatus`, `safeMessage`);
  user-facing messages never leak internals; unexpected errors are logged with a request ID and reported to monitoring.
- Configuration is centralised: environment is read only in `src/lib/env.ts` (Zod-validated, fail-fast at boot).
- Payload collections are thin config; business rules live in modules and are called from hooks/access functions.
- ESLint `no-restricted-imports` rules in `eslint.config.mjs` enforce the boundaries. Do not weaken them.
- Admin = Payload admin at `/admin`, customised (branding, custom views, dashboard widgets). Do not build a second
  parallel admin without owner approval (ADR-002).
- Any new architectural decision gets an ADR entry in `docs/ARCHITECTURE.md` section 8 before implementation.

---

## 4. Coding standards

- `strict` TypeScript plus `noUncheckedIndexedAccess`. **No `any`** (ESLint error). No `@ts-ignore`; `@ts-expect-error`
  only with a ≥15-character reason. No unsafe `as` assertions to silence errors; parse with Zod instead.
- No non-null assertions (`!`). Use narrowing or explicit errors.
- Small, focused functions and components. Soft limits: file ≤300 lines, function complexity ≤12. Split, don't suppress.
- Descriptive names; no abbreviations except universal ones (id, url, seo). Booleans read as predicates (`isPublished`).
- Validate all external data (requests, env, webhooks, third-party responses) with Zod. Derive types from schemas.
- Explicit error handling; never `catch {}` silently. Never log secrets, tokens, passwords, full IPs or message bodies.
- No `console.log` in app code; use the structured logger. (`console.warn/error` allowed.)
- Use `import type` for type-only imports. Use path alias `@/`.
- Time is stored UTC; format at the edge. Money/IDs never as floats.
- No dead code, no commented-out code, no unused exports.
- Formatting is owned by Prettier; linting by ESLint. Do not debate style in code review.
- Comments explain *why*, not *what*. Complex decisions link to an ADR.
- Database: all schema change via migrations (never `push` outside throwaway local experiments, never edit a
  production schema by hand). Every FK, unique and not-null constraint is deliberate; index every column used in
  filters/sorts at scale. Multi-step writes use transactions.
- Payload access control: **every collection and global defines explicit `access` for create/read/update/delete (and
  admin/unlock where applicable)**. Never rely on defaults. A unit test enumerates all collections and fails if any is
  missing.

---

## 5. Security requirements (baseline: OWASP ASVS 5.0; details in `docs/SECURITY.md`)

1. **Authorisation is server-side, always.** Hiding a button is not authorisation. Every privileged operation checks
   the permission matrix (`src/access/permissions.ts`, mirrors `docs/USER_ROLES.md`) on the server.
2. Default deny. New resource ⇒ explicit permissions for all seven roles before merge.
3. Secrets: environment variables only, validated at boot; `.env` never committed; only `NEXT_PUBLIC_*` values reach
   the client and they must be non-sensitive. Never hardcode a credential. Never log one.
4. No universal/default administrator password. First admin is created via the documented bootstrap CLI procedure
   *before* the app is exposed publicly (Payload's open "create first user" screen is a takeover risk).
5. Public forms: server-side Zod validation, rate limiting, honeypot + Turnstile (when credentials exist), duplicate
   submission protection, CSRF/origin checks, size limits, output encoding. Never trust client validation.
6. Uploads: allow-listed MIME types verified by content, size limits, no SVG upload unless sanitised, randomised
   storage keys, no executable types, served from the media origin, alt text required for images.
7. No SSRF: never fetch arbitrary user-supplied URLs; if unavoidable, allow-list and block private ranges.
8. Render rich text through the sanctioned serializer only; never `dangerouslySetInnerHTML` with unsanitised data.
9. Security headers on every response; CSP with nonces (Gate 9); `/admin` and `/api` are `noindex` and disallowed in robots.
10. Cookies: HttpOnly, Secure (non-dev), SameSite per ADR; short session lifetimes; lockout after repeated failures.
11. Audit log all sensitive actions (auth events, role changes, publish/unpublish, deletes, exports, settings changes).
    Never store passwords, tokens or secrets in audit metadata. Audit records are append-only.
12. Minimise PII: store hashed IPs (HMAC), apply retention policy (pending decision), export only for authorised roles.
13. Do not disable a protection (CSP, CSRF, access check, TLS verification) to make a feature work. Fix the feature.
14. Dependencies: `pnpm audit --prod` high/critical findings block merge unless an exception is documented in
    `docs/SECURITY.md`. Keep Next.js and Payload on patched releases.
15. Third-party integrations (Turnstile, SMTP, S3, Sentry) are implemented properly but remain **Unverified** until
    real credentials are supplied; document the configuration procedure.
16. Document every known security limitation; do not hide it.

---

## 6. Design standards (details in `docs/DESIGN_SYSTEM.md`)

- Original premium identity. References (minimalist Apple, Stripe typography/hierarchy, Linear precision, Microsoft
  enterprise IA) are inspiration, never copied layouts or assets. No generic Bootstrap-style templates.
- All styling values come from design tokens (`src/design/tokens.css`, Tailwind v4 `@theme`): colour, type, spacing,
  radii, shadows, container widths, breakpoints, motion durations, component sizes. No hard-coded one-off values.
- Reusable components; each defines default, hover, focus-visible, active, disabled, loading, error, success and
  empty states where applicable.
- Responsive across mobile, tablet, desktop; test at 320px width and 200% zoom.
- `prefers-reduced-motion` respected; the site must look complete with animation disabled. Animation is purposeful and
  never blocks content.
- Brand identity (name, tagline, colours, logo, contact, socials) is **never hardcoded**. It comes from Site Settings
  and shows clearly labelled placeholders until supplied.
- Tailwind is imported only in the public `(site)` route group, never in the Payload admin group.
- Brand colours must pass contrast checks (WCAG 2.2 AA) before they can be saved.

---

## 7. Accessibility and performance (budgets are targets to *measure*, not assume)

- WCAG 2.2 AA. Semantic HTML first; ARIA only to fill genuine gaps. Visible focus, labelled controls, accessible
  errors, logical heading order, alt text, keyboard operability, skip link.
- Accessibility is built into each component, then tested (axe + manual keyboard pass), not retrofitted.
- Budgets: LCP ≤ 2.5 s, INP ≤ 200 ms (field metric; TBT is the lab proxy), CLS ≤ 0.1; Lighthouse Performance ≥ 90,
  Accessibility ≥ 95, SEO ≥ 95. Report measured values with the exact command and environment.
- Minimise client JS; use `next/image`, `next/font`, pagination, indexed queries, caching/ISR with on-demand revalidation.

---

## 8. Testing requirements (details in `docs/TESTING.md`)

- Every module ships with tests in the same change. Business logic and permissions need unit tests; Payload-backed
  behaviour needs integration tests against the real PostgreSQL **test** database; user journeys need Playwright.
- Integration tests must refuse to run against any database whose name does not end in `_test`.
- Authorisation test matrix is generated from the permission matrix: every role × resource × operation is asserted.
- The 13 mandatory user journeys (directive §15) all need E2E tests; the unauthorised-access journey must pass.
- A bug fix includes a regression test that fails without the fix.
- Tests assert behaviour, not implementation. No flaky tests merged; quarantine requires a logged issue and owner.
- Never weaken or delete a test to pass a gate.
- Record every run in `docs/DEVELOPMENT_LOG.md`: command, date, commit SHA, pass/fail/skip counts.

---

## 9. Development gates (sequential; do not skip ahead)

| Gate | Scope | Minimum exit evidence |
|---|---|---|
| 1 | Inspect environment, establish architecture | `docs/PROJECT_AUDIT.md` completed with real inspection output |
| 2 | Initialise project, verify build | install OK; `typecheck`, `lint`, `build`, dev server start (all executed) |
| 3 | Design system + reusable components | component tests, axe on component gallery, tokens documented |
| 4 | Public website | pages render from data, responsive checks, forms handled server-side |
| 5 | Database + CMS | migrations apply to empty DB, integration tests, seed/unseed commands |
| 6 | Authentication + permissions | role matrix test green, lockout, bootstrap procedure tested |
| 7 | Admin dashboard | real-data statistics verified against DB queries |
| 8 | Business modules | enquiries, clients, users, media, SEO, audit, settings work end-to-end |
| 9 | Security controls | headers/CSP, rate limits, upload tests, dependency audit, ASVS checklist |
| 10 | Performance + accessibility | Lighthouse + axe results recorded with measured values |
| 11 | End-to-end completion | all 13 journeys pass; regression suite green |
| 12 | Production deployment + docs | Docker build, CI green, deploy/rollback/restore documented and rehearsed on staging |

**Per-gate protocol:** (1) review requirements; (2) brief plan; (3) implement; (4) run dev server; (5) run production
build; (6) run relevant tests; (7) inspect output; (8) identify failures; (9) fix root causes; (10) rerun affected tests;
(11) run regression suite; (12) update docs; (13) record status.

**Gate report (mandatory, in `docs/DEVELOPMENT_LOG.md` and the chat):** implemented · files created/modified · tests
executed · passed · failed · bugs found · bugs fixed · remaining issues · **approved / not approved**.

**Severity:** *Critical* (security hole, data loss, broken core journey, build failure), *High* (feature broken, access
control gap, a11y blocker), *Medium*, *Low*. Critical/High block the gate. If a gate fails, stay in it. The owner
approves each gate; do not self-approve and move on.

Debugging rule: read the full error, find the root cause, fix it, rerun, check regressions. No random edits.

---

## 10. Documentation standards

- Required docs: `README.md`, `docs/PROJECT_AUDIT.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `DESIGN_SYSTEM.md`,
  `SECURITY.md`, `TESTING.md`, `DEPLOYMENT.md`, `BACKUP_AND_RECOVERY.md`, `USER_ROLES.md`, `API_DOCUMENTATION.md`,
  `DEVELOPMENT_LOG.md`.
- Update docs in the same change as the code. A PR that changes behaviour without updating docs is incomplete.
- Every claim is tagged where needed: **Decided / Implemented / Verified / Unverified / Planned**.
- `DEVELOPMENT_LOG.md` is append-only, newest first, one entry per work session/gate with evidence.
- Architectural decisions use ADRs (context, decision, alternatives, consequences, status).
- Docs must be accurate to the current code. Delete or mark **Planned** anything that does not exist.

---

## 11. Git and version control

- Git is the safety net. Check `git status` and the active branch before starting; never work with unrelated
  uncommitted changes mixed in.
- Branching: `main` is always releasable and protected. Work on `gate-N/<topic>` or `feat|fix|chore/<topic>` branches;
  merge via PR with passing CI. Tag each approved gate: `gate-N-approved`.
- Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`, `refactor:`, `perf:`, `ci:`, `build:`), small
  and focused, imperative subject ≤72 chars, body explains *why*.
- **Never**: force-push shared branches, `git reset --hard` / `git clean -fd` without owner approval, rewrite
  published history, commit `.env*` (except `.env.example`), commit secrets, `node_modules`, `.next`, or build output.
- Commit generated artefacts that must be reviewed (`payload-types.ts`, importMap, migration files) and never
  hand-edit them (regenerate).
- Migrations are immutable once merged; fix forward with a new migration.
- Lockfile changes only via `pnpm` commands; review diffs for unexpected packages.
- Windows 11 development: LF line endings (`.gitattributes`), repository ideally inside WSL2 filesystem.
- PR checklist: typecheck ✔ lint ✔ format ✔ tests ✔ docs updated ✔ permissions/ACL reviewed ✔ migration reviewed ✔
  no secrets ✔ accessibility considered ✔.

---

## 12. Commands (defined in `package.json`; verified at Gate 2)

`pnpm dev` · `pnpm build` · `pnpm start` · `pnpm typecheck` · `pnpm lint` · `pnpm format:check` · `pnpm test:unit` ·
`pnpm test:integration` · `pnpm test:e2e` · `pnpm test:a11y` · `pnpm lighthouse` · `pnpm migrate` ·
`pnpm migrate:create` · `pnpm generate:types` · `pnpm db:up` · `pnpm check`. Run `pnpm check` before every commit.

---

## 13. Company identity

All of: company name, tagline, brand colours, logo, corporate email, address, telephone, social links are
**[TO BE PROVIDED]**. Keep them configurable in the Site Settings global with visible placeholder markers. Never
infer or invent them.

---

## 14. Working with the owner

- Make routine technical decisions yourself and record them. Escalate with alternatives and a recommendation when a
  decision has significant architectural, financial, security or operational consequences (see
  `docs/ARCHITECTURE.md` section 9 for open items).
- Ask only for information not already provided. Don't re-ask.
- Never perform destructive operations (deleting data/volumes/branches, dropping databases, overwriting existing
  work) without explicit approval. Inspect before changing; preserve existing user data and source code.
- Do not stop after producing a homepage, a design or a schema; the objective is the full working platform, delivered
  gate by gate with honest reporting.

---

## 15. Definition of Done (per change)

Code implemented · types/lint/format clean · tests written and executed with evidence · permissions defined and tested ·
errors and states handled · accessibility checked · docs updated · log entry added · no placeholder code · no secrets
· reviewed diff.
