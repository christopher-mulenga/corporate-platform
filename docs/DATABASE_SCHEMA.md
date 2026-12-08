# Database Schema (design)

**Status:** design only. No migration exists; no database has been created or queried. Everything here is **Planned**.
Payload owns the physical table naming (snake_case tables, `_rels` join tables, `_v` version tables for drafts), so this
document specifies *collections, fields, relationships, constraints and indexes*; the generated SQL is reviewed in the
first migration at Gate 5 and this document is then updated to match.

## 1. Conventions

- Primary keys: UUID (`idType: 'uuid'`, decision ADR-007, must be set before the first migration).
- Timestamps: `created_at`, `updated_at` (timestamptz, UTC) on all collections.
- Status workflows use Payload drafts/versions where editors need history; otherwise an enum column.
- Soft-delete/archive via status, never silent hard delete for business records (enquiries, clients). Hard delete allowed
  for taxonomy rows with no references, and for media with no references.
- Every FK has an explicit `ON DELETE` rule chosen deliberately (RESTRICT by default; SET NULL where history must survive).
- No sensitive data stored unnecessarily: IPs are HMAC-hashed; message bodies are not logged; audit metadata is allow-listed.

## 2. Directive entity → implementation mapping

| Directive entity | Implementation | Note |
|---|---|---|
| users | `users` (Payload auth collection) | adds `role`, `status`, `displayName`, `lastLoginAt` |
| roles, permissions | `users.role` enum + code matrix (`src/access/permissions.ts`) | no tables (ADR-010) [P: runtime-editable?] |
| pages | `pages` | drafts + schedule |
| navigation_items | `navigation` global (array of items) | |
| services, service_categories | `services`, `service-categories` | |
| projects, project_categories | `projects`, `project-categories` | |
| articles, article_categories, tags | `articles`, `article-categories`, `tags` | |
| media | `media` (Payload upload collection) | binary in S3; DB metadata only |
| enquiries | `enquiries` | |
| enquiry_notes | `enquiry-notes` | |
| enquiry_assignments | `enquiries.assigned_to` + audit trail | history from `audit-logs` (ADR-012) |
| clients | `clients` | not auto-created from enquiries |
| notifications | email via adapter; **in-app notifications table deferred** [P] | |
| audit_logs | `audit-logs` | append-only |
| site_settings | `site-settings` global | split: public vs protected fields |
| (extra) redirects | `redirects` via plugin | |
| (extra) rate limiting | `rate_limit_buckets` (non-Payload table via migration) | ADR-015 |
| Payload internal | `payload_preferences`, `payload_migrations`, `payload_locked_documents`, `payload_jobs`, `*_v`, `*_rels` | managed by Payload |

## 3. Relationship overview

```mermaid
erDiagram
  users ||--o{ articles : "author"
  users ||--o{ enquiries : "assigned_to"
  users ||--o{ enquiry_notes : "author"
  users ||--o{ audit_logs : "actor (nullable)"
  service_categories ||--o{ services : categorises
  services }o--o{ services : related
  services }o--o{ projects : "related"
  project_categories ||--o{ projects : categorises
  article_categories ||--o{ articles : categorises
  articles }o--o{ tags : tagged
  media ||--o{ services : "featured image"
  media ||--o{ projects : "featured + gallery"
  media ||--o{ articles : "featured image"
  clients ||--o{ enquiries : "linked (optional)"
  enquiries ||--o{ enquiry_notes : has
  services ||--o{ enquiries : "about (optional)"
```

## 4. Collections (fields of note)

**users**: email (unique), password (hashed by Payload), `role` enum [super_admin, administrator, content_manager,
marketing_manager, sales_manager, editor, viewer], `status` enum [active, deactivated], display name, lock/attempt
fields (Payload), `last_login_at`. Index: email unique, `role`, `status`.

**media**: filename, mime_type, filesize, width/height, `alt` (required for images), `caption`, folder/tag,
`uploaded_by` → users (SET NULL), storage key, generated sizes. Index: `created_at`, mime type.

**pages**: `slug` (unique, normalised), title, layout blocks (rich text/hero/CTA…), SEO group (title, description,
canonical, OG, robots), `status` (draft/published/archived), `published_at`, `scheduled_at`. Index: unique slug;
(status, published_at).

**services**: slug unique, title, summary, body, benefits[], deliverables[], category → service-categories (RESTRICT),
featured_image → media (SET NULL), related_services[] (self M2M), related_projects[] (M2M), SEO group, status,
published_at, sort_order. Index: unique slug; (status, sort_order); category.

**projects**: slug unique, title, summary, body, objectives, technologies[], outcomes (only when verified, flagged
`outcomes_verified` boolean), category, gallery[] → media, client_display_name (free text; no auto link), related
projects, SEO, status, published_at. Index: unique slug; (status, published_at); category. Search/filter: category,
technology, text (ILIKE; FTS if measured).

**articles**: slug unique, title, excerpt, body (Lexical), `reading_time_minutes` (computed on save), author → users
(SET NULL, with author snapshot), category, tags[], featured_image, SEO, status [draft, scheduled, published,
archived], `published_at`, `scheduled_at`. Index: unique slug; (status, published_at DESC); category; author.

**enquiries**: `reference` (human-readable, unique), name, email, phone (nullable), subject, `category` enum, message,
`service_id` → services (SET NULL, nullable), `status` enum [new, under_review, assigned, in_progress, awaiting_response,
resolved, closed] default `new`, `assigned_to` → users (SET NULL), `follow_up_at`, `client_id` → clients (SET NULL),
`privacy_consent_at` (NOT NULL), `privacy_policy_version` (NOT NULL), `source_path`, `ip_hash` (HMAC),
`user_agent` (truncated), `submission_key` (unique; idempotency/duplicate protection), `content_hash` (+ window check),
`spam_score`/`flagged`. Index: unique reference, unique submission_key; (status, created_at DESC); assigned_to;
follow_up_at (partial where not null); email (lower). Constraint: status transitions validated in domain code.

**enquiry-notes**: enquiry_id → enquiries (CASCADE only if enquiries are ever hard-deleted, otherwise RESTRICT),
author → users (SET NULL, `author_name_snapshot`), body, created_at. Index: (enquiry_id, created_at).

**clients**: organisation name, contact name(s), email, phone, address, `status` enum [prospect, active, inactive,
archived], internal_notes (array/relation), owner → users (SET NULL), `created_from_enquiry_id` (nullable; set only by an
explicit "convert to client" action). Index: lower(email), status, owner.

**audit-logs** (append-only): `actor_id` → users (SET NULL), `actor_email_snapshot`, `action` (e.g.
`auth.login.success`, `auth.login.failure`, `user.role.change`, `content.publish`, `enquiry.export`), `resource_type`,
`resource_id` (text), `outcome` [success, failure, denied], `metadata` jsonb (allow-listed keys only, no secrets),
`ip_hash`, `request_id`, `created_at`. Index: (resource_type, resource_id, created_at), (actor_id, created_at),
(action, created_at). Access: create only via server code (Local API with controlled override); read: super_admin,
administrator; update/delete: denied for everyone. Gate 9 adds DB-level protection (trigger and/or role grants).

**site-settings** (global): company name, tagline, logo → media, brand colours (contrast-validated), contact
email/phone/address, social links, SEO defaults, privacy policy version/links, email settings (non-secret: from name,
notification recipients; **secrets stay in env, not DB**), `is_placeholder` markers per identity field.

**navigation** (global): items[] {label, link (page ref or URL), children[], visible}.

**rate_limit_buckets**: `key_hash`, `route`, `window_start`, `count`; unique (key_hash, route, window_start); old rows
purged by a scheduled job. Created by a hand-written, reviewed migration.

## 5. Migration and recovery strategy

1. `payload migrate:create <name>` after any schema-affecting change; commit the generated SQL/TS and snapshot JSON.
2. Review each migration (indexes, locks, data backfills). Large backfills are batched.
3. Migrations are immutable after merge; corrections are new migrations. Every migration has a working `down` where
   feasible; destructive `down` steps are documented.
4. CI applies all migrations to an empty database and runs integration tests (Gate 5 evidence).
5. Production: run `migrate` as a release step before the new app version; take a backup/snapshot first; follow
   `docs/DEPLOYMENT.md` and (Gate 12) `BACKUP_AND_RECOVERY.md`.
6. Never run `push` outside a disposable local experiment; never alter production schema by hand.

## 6. Open items

Retention periods for enquiries/clients/audit logs [P D-OPEN-5]; in-app notifications [P]; localisation [P D-OPEN-10];
runtime-editable permissions [P D-OPEN-4].
