# User Roles and Permission Matrix

**Status:** proposal, **Planned**, awaiting owner approval. Not implemented or tested. Once approved, this matrix is
mirrored in `src/access/permissions.ts` and every cell becomes an automated authorisation test (Gate 6).

## 1. Principles

1. Server-side enforcement on every operation; UI hiding is cosmetic.
2. Default deny: anything not listed is denied.
3. One role per user (ADR-010). Roles cannot be edited at runtime in v1 [P D-OPEN-4].
4. Least privilege: PII (enquiries, clients) is limited to roles with a business need.
5. Privilege-escalation guards: users cannot change their own role or status; only Super Administrators may grant or
   revoke Super Administrator; the last active Super Administrator cannot be demoted/deactivated/deleted; Administrators
   cannot modify Super Administrators.
6. Publishing is a separate permission from editing.
7. Every role change, deactivation, export, publish/unpublish, delete and settings change is audited.

## 2. Roles

| # | Role | Intent |
|---|---|---|
| 1 | Super Administrator | Owns the system: users, security-relevant settings, everything |
| 2 | Administrator | Runs day-to-day administration, all business data, non-security settings |
| 3 | Content Manager | Owns website content and publishing |
| 4 | Marketing Manager | Blog, projects, SEO, media; sees enquiry volume for campaigns |
| 5 | Sales Manager | Owns enquiries and clients |
| 6 | Editor | Drafts content; cannot publish or delete |
| 7 | Viewer | Read-only on content and the dashboard; no personal data |

## 3. Legend

`C` create · `R` read · `U` update · `D` delete/archive · `P` publish/unpublish · `A` assign · `X` export ·
`S` status change · `-` no access · `R*` read with restrictions (see notes)

## 4. Matrix

| Resource | Super Admin | Admin | Content Mgr | Marketing Mgr | Sales Mgr | Editor | Viewer |
|---|---|---|---|---|---|---|---|
| Pages | CRUDP | CRUDP | CRUDP | R | R | CRU (draft) | R |
| Navigation | CRUD | CRUD | CRUD | R | R | R | R |
| Services | CRUDP | CRUDP | CRUDP | RU (SEO fields) | R | CRU (draft) | R |
| Service categories | CRUD | CRUD | CRUD | R | R | R | R |
| Projects | CRUDP | CRUDP | CRUDP | CRUP | R | CRU (draft) | R |
| Project categories | CRUD | CRUD | CRUD | CRUD | R | R | R |
| Articles | CRUDP | CRUDP | CRUDP | CRUDP | R | CRU (draft) | R |
| Article categories / tags | CRUD | CRUD | CRUD | CRUD | R | CR | R |
| Media | CRUD | CRUD | CRUD | CRUD | R | CRU (own uploads) | R |
| SEO (meta, redirects) | CRUD | CRUD | CRUD | CRUD | - | R | R |
| Enquiries | RUSAX | RUSAX | - | R* | RUSAX | - | - |
| Enquiry notes | CRUD | CRUD | - | - | CRU (own), D (own) | - | - |
| Clients | CRUDX | CRUDX | - | - | CRUDX | - | - |
| Users | CRUD | CRU (not Super Admins) | - | - | - | - | - |
| Role assignment | all roles | roles 2-7 only | - | - | - | - | - |
| Sessions (view/revoke) | all | non-Super users | own | own | own | own | own |
| Audit logs | R | R | - | - | - | - | - |
| Site settings: general (company, contact, social, SEO defaults) | RU | RU | RU (branding/SEO) | - | - | - | R |
| Site settings: protected (email recipients, privacy version, system) | RU | R | - | - | - | - | - |
| Dashboard: content stats | R | R | R | R | R | R | R |
| Dashboard: enquiry/client stats | R | R | - | R* | R | - | - |
| Dashboard: user/activity stats | R | R | - | - | - | - | - |

## 5. Notes

- `R*` Marketing Manager on enquiries: read-only aggregate counts and category/source breakdown; no names, emails,
  phones or message bodies; no export. Implemented as field-level access plus a dedicated aggregate query [Planned].
- Editor "draft": may create/edit only documents in draft status; saving does not publish. Cannot change `status` to
  published or delete.
- Editor media: may upload and edit own uploads; cannot delete.
- Sales Manager notes: may edit/delete only own notes; Admins may moderate any.
- Export (`X`) requires an audit record and is rate-limited; formula-injection neutralisation of CSV cells is mandatory
  (a recent Payload release fixed the same class of issue; our own exports must also be safe).
- Viewer cannot see drafts of unpublished enquiries/clients by definition (no access); content drafts are readable.
- Account lifecycle: deactivation revokes sessions immediately; deactivated accounts cannot log in or use API keys.
- API keys (Payload) are disabled for all roles unless a concrete requirement is approved.

## 6. Authentication-related requirements (Gate 6)

Secure login/logout, password reset with expiring single-use token, strong password policy, lockout after repeated
failures, short session lifetime with re-auth for sensitive actions, MFA for privileged roles (approach: D-OPEN-2),
first-administrator bootstrap by CLI before public exposure (no default credentials, ever).

## 7. Test plan (not yet written)

Generated test: for each role × resource × operation, assert allowed/denied against the real Payload instance and the
public API surface; plus escalation-guard tests (self-promotion, last Super Admin, Admin vs Super Admin) and an
unauthenticated sweep proving every protected route and endpoint returns 401/403/redirect.
