# Testing Strategy

**Status:** strategy and configuration only. **No test has been written or executed.** Configuration files
(`vitest.config.mts`, `playwright.config.ts`, `lighthouserc.json`, CI workflow) are unverified until Gate 2.
`tests/integration/global-setup.ts` intentionally throws so integration tests cannot pass vacuously before Gate 5.

## 1. Pyramid and tooling

| Level | Tool | Scope | Runs on |
|---|---|---|---|
| Unit | Vitest (`unit` project, jsdom) | domain rules, Zod schemas, permission functions, utilities, hooks logic | every commit, CI |
| Component | React Testing Library (in `unit`) | UI components, states, accessibility roles/labels | every commit |
| Integration | Vitest (`integration` project, node) | Payload Local API + real PostgreSQL **test** DB: access control, hooks, migrations, audit, enquiries workflow | CI, pre-merge |
| E2E | Playwright | user journeys across browsers/devices | CI (Chromium), nightly all projects |
| Accessibility | `@axe-core/playwright` + manual keyboard/screen-reader | key pages and components | CI + manual per gate |
| Performance | Lighthouse CI | budgets in `lighthouserc.json` | CI on built app; lab TBT proxies INP |
| Load | k6 (Docker/binary) | public pages, enquiry submit, admin list endpoints | before release, staging only |
| Security | matrix tests, abuse tests, `pnpm audit`, ZAP baseline | see SECURITY.md §8 | CI + staging |

## 2. Rules

- Tests ship with the code they cover. Bug fixes include a failing-first regression test.
- Behaviour over implementation; no snapshot sprawl; no sleeps (use Playwright auto-wait/assertions).
- Integration tests refuse to run unless the DB name ends in `_test`; each file starts from a known state.
- E2E data is created by tests/fixtures, never by relying on dev seed data; seed data never runs in staging/production.
- Flaky tests are fixed or quarantined with an issue; never retried into green silently (CI retries are reported).
- Never weaken, skip or delete a test to pass a gate.

## 3. Initial coverage thresholds (business-logic surface; raised at Gate 11)

Lines 80 / functions 80 / statements 80 / branches 70 for `src/modules`, `src/access`, `src/lib` (configured, unverified).

## 4. Integration test database

`docker compose up -d postgres` creates `app_dev` and, via the init script, `app_test`. Global setup (Gate 5) must: assert
the DB name ends with `_test`; run migrations fresh; expose a Payload instance; clean/teardown. CI uses a Postgres
service container (see `.github/workflows/ci.yml`).

## 5. Mandatory journeys (directive §15), E2E status

| # | Journey | Spec | Status |
|---|---|---|---|
| 1 | Visitor opens homepage | `tests/e2e/homepage.spec.ts` | Not written |
| 2 | Visitor navigates to a service | `tests/e2e/service-navigation.spec.ts` | Not written |
| 3 | Visitor submits an enquiry | `tests/e2e/enquiry-submit.spec.ts` | Not written |
| 4 | Enquiry is saved | `tests/integration/enquiries.test.ts` + E2E check | Not written |
| 5 | Administrator receives notification | integration test with Mailpit/mock transport (real SMTP **Unverified**) | Not written |
| 6 | Administrator logs in | `tests/e2e/admin-login.spec.ts` | Not written |
| 7 | Administrator reviews enquiry | `tests/e2e/enquiry-review.spec.ts` | Not written |
| 8 | Administrator changes status | `tests/e2e/enquiry-status.spec.ts` | Not written |
| 9 | Content manager creates article | `tests/e2e/article-create.spec.ts` | Not written |
| 10 | Article is published | `tests/e2e/article-publish.spec.ts` | Not written |
| 11 | Public site displays article | `tests/e2e/article-public.spec.ts` | Not written |
| 12 | Unauthorised user hits protected route | `tests/e2e/access-denied.spec.ts` | Not written |
| 13 | System denies access | same + permission-matrix integration test | Not written |

## 6. Accessibility testing

axe on every public page template and the component gallery (zero serious/critical violations to pass); manual: tab
order, focus visibility, 200% zoom/320px reflow, reduced motion, screen reader smoke test (NVDA on Windows; VoiceOver
if available). Record results per gate; automated tools do not prove conformance.

## 7. Performance testing

Lighthouse CI on production build (3 runs/URL, medians). Budgets: Perf ≥ 0.9, A11y ≥ 0.95, SEO ≥ 0.95, LCP ≤ 2.5 s,
CLS ≤ 0.1, TBT ≤ 200 ms (warn; proxy for INP). Field INP requires real-user monitoring (not available pre-launch).
Record device/network assumptions with each result.

## 8. Evidence format (copied to DEVELOPMENT_LOG.md)

`date · commit SHA · command · environment (OS/Node) · result (exit code, passed/failed/skipped) · notes`.
A result without this record does not count as verified.

## 9. Current verified status

Executed: none. Config syntax checks done in the authoring sandbox only: JSON and YAML files parse; the Postgres init
shell script passes `sh -n`. These checks do **not** validate semantics against the real tools.
