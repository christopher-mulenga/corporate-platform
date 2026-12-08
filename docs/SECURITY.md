# Security

**Status:** security *design and requirements* (**Planned**). No control below has been implemented or tested.
Baseline: OWASP ASVS 5.0 (level target to be set with the owner; recommended L2 for admin and PII handling).

## 1. Assets and trust boundaries

Assets: staff credentials/sessions, enquiry and client PII, unpublished content, audit logs, secrets, media bucket,
database. Boundaries: Internet ↔ Cloudflare ↔ app; app ↔ PostgreSQL / S3 / SMTP / Sentry; public routes ↔ admin routes.

## 2. Threats and planned controls

| Threat (ASVS area) | Planned control | Status |
|---|---|---|
| Broken access control | Explicit Payload access on all collections/globals/operations; central permission matrix; automated role×resource×operation tests; default deny | Planned (G6) |
| Injection | Payload/Drizzle parameterised queries; no raw SQL except reviewed migrations; Zod on inputs | Planned |
| XSS | React escaping; sanctioned rich-text serializer; no unsanitised `dangerouslySetInnerHTML`; CSP with nonces | Planned (G9) |
| CSRF | Cookie `SameSite`, Payload CSRF allow-list (`PAYLOAD_ALLOWED_ORIGINS`), Origin checks on custom mutating routes | Planned |
| AuthN weaknesses | Payload auth, password policy, lockout, short sessions, reset-token expiry, MFA (decision D-OPEN-2) | Planned (G6) |
| First-user takeover | Bootstrap CLI before exposure; edge block of `/admin` until an admin exists | Planned (G6) |
| Brute force / abuse | Payload lockout; Cloudflare rate rules; app limiter on forms/login | Planned |
| Insecure uploads | MIME allow-list verified by content, size caps, no SVG (or sanitised), random keys, separate origin, alt text | Planned (G5/G9) |
| SSRF | No user-controlled outbound fetch; disable URL-based upload features unless allow-listed | Planned |
| Session security | HttpOnly + Secure + SameSite cookies; revoke on deactivation/password change | Planned |
| Info disclosure | Typed safe errors, no stack traces to clients, `poweredByHeader: false`, generic auth messages | Partly configured (header off) |
| Secrets | Env-only, Zod-validated at boot, never `NEXT_PUBLIC_` for secrets, `.env` git-ignored, deny-read in Claude settings | Configured, unverified |
| Dependency vulns | `pnpm audit --prod` in CI; Dependabot; patched Next/Payload; read release notes on upgrade | Configured, unverified |
| Supply chain | Lockfile, `--frozen-lockfile`, SHA-pinned Actions (G12), review new packages | Planned |
| Audit tampering | Append-only collection + DB role/trigger hardening | Planned (G9) |
| Data exposure via GraphQL/REST | GraphQL disabled; REST governed by access functions | Planned |
| CSV export injection | Neutralise formula-prefixed cells | Planned |

## 3. Security headers (configured in `next.config.ts`, unverified)

`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`,
HSTS (production only), `poweredByHeader` off. **CSP is not yet defined** (section 6).

## 4. Authentication and sessions (design)

Payload `users` collection; cookie sessions; configure token expiration, lockout (`maxLoginAttempts`, `lockTime` [R]),
verify/forgot-password flows with SMTP; revoke sessions on deactivate/role change; re-authentication for sensitive
actions [Planned]. No API keys. No default accounts. First admin created with a CLI that prompts for the password
interactively (never from env or arguments) [Planned].

## 5. Privacy and data handling

Store the minimum: name, email, optional phone, message, consent timestamp + policy version. IP stored only as HMAC
hash (`IP_HASH_SECRET`). Message bodies and PII never in logs or audit metadata. Retention and deletion procedures
[P D-OPEN-5]; legal review of applicable data-protection obligations for the company's jurisdiction(s) is required
and is not provided by this document.

## 6. Content Security Policy plan (Gate 9)

Per-request nonce via `src/proxy.ts`; strict policy for public site; separate, tested policy for Payload admin (which
needs specific allowances); `frame-ancestors 'self'`; `report-uri`/Sentry reporting first in report-only mode, then
enforced. Never weaken CSP to make a feature work.

## 7. Indexing of private routes

`robots.ts` disallows `/admin` and `/api`; `X-Robots-Tag: noindex` header on those paths; admin pages `noindex`.

## 8. Security testing process

Authorisation matrix tests; unauthenticated route sweep; upload abuse tests (type spoofing, oversize, polyglot);
form abuse tests (rate limit, duplicate, honeypot, oversize); header checks; `pnpm audit`; OWASP ZAP baseline scan against
staging; manual ASVS checklist sign-off recorded in the log. None executed yet.

## 9. Incident basics

Rotate `PAYLOAD_SECRET` and credentials on suspected compromise (invalidates sessions); revoke S3/SMTP keys; review
audit log; restore per `BACKUP_AND_RECOVERY.md` (Gate 12).

## 10. Known limitations (current)

1. Nothing is implemented; all controls are plans.
2. MFA not available natively as far as confirmed; decision pending (D-OPEN-2).
3. Turnstile, Sentry, SMTP, S3 integrations will remain **Unverified** until real credentials are supplied.
4. Audit append-only guarantee is application-level until Gate 9 DB hardening.
5. Next.js/Payload advisories evolve; Next.js had seven advisories patched on 2026-11-03 (fixed in 16.4.5); re-check
   advisories at every install and before every release.
6. ASVS level and legal compliance scope not yet agreed.
