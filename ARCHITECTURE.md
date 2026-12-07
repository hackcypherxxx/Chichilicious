# Architecture & Decision Records — Chichilicious Puppies

## System Overview

```
Browser (Public / Admin)
   │
   ├── Public Pages (RSC + ISR revalidate=60, instant revalidatePath on admin mutation)
   ├── Admin Dashboard (Dynamic no-store, Middleware + per-page & per-action RBAC session check)
   ├── Direct Signed Upload ──► Cloudinary (fl_strip_profile strips EXIF/GPS on ingest)
   └── Server Actions / Route Handlers
          ├── Validation (Shared Zod schemas, honeypot, Turnstile, Upstash rate limit)
          ├── Service Layer (import "server-only")
          │      ├── Neon Serverless PostgreSQL (Drizzle ORM + versioned SQL migrations)
          │      ├── Brevo v3 Transactional & Double Opt-In Contacts (async via next/server after())
          │      └── Cloudinary Admin API (signing, private short-lived URLs, deletion)
          └── Verified Webhooks (/api/webhooks/brevo, /api/webhooks/cloudinary)
```

## Directory Structure

- `src/app/(public)/` — Public editorial site (RSC by default, ISR + on-demand revalidation)
- `src/app/admin/` — Authenticated administration dashboard (`force-dynamic`)
- `src/app/api/` — Route Handlers (Better Auth, Cloudinary signing, private document download, Brevo/Cloudinary webhooks, health check)
- `src/features/` — Feature-based server-only services & Server Actions (`puppies`, `parents`, `inquiries`, `site`, `admin`)
- `src/lib/` — Shared infrastructure (`db`, `auth`, `cloudinary`, `brevo`, `security`, `validation`, `design-tokens.ts`, `motion.ts`)
- `drizzle/` — Versioned SQL migrations committed to git
- `tests/` — Vitest unit/service tests & Playwright E2E + Axe accessibility suite

---

## Architecture Decision Records (ADRs)

### ADR-001: Neon Serverless PostgreSQL

- **Context**: Full-stack Next.js deployed serverless on Vercel requires Postgres without connection exhaustion, plus isolated preview branches per PR.
- **Decision**: Use Neon Serverless Postgres with pooled HTTP/PgBouncer `DATABASE_URL` at runtime and unpooled `DATABASE_URL_UNPOOLED` for Drizzle migrations.
- **Consequences**: Zero idle compute cost, instant PR database branching, and built-in Point-in-Time Recovery (PITR).

### ADR-002: Drizzle ORM with Committed SQL Migrations

- **Context**: Need strict TypeScript types, zero runtime ORM bloat on serverless cold starts, and full support for PostgreSQL partial unique indexes, CHECK constraints, and sex-enforcement triggers.
- **Decision**: Use Drizzle ORM with raw SQL migrations stored in `drizzle/`.
- **Consequences**: Database enforces critical invariants directly (at most one active placement per puppy via partial unique index, sire=male / dam=female via trigger, unique `media_asset_id` across `puppy_photos`, fee requires `fee_enabled`).

### ADR-003: Better Auth (Admin-Only, Defense-in-Depth RBAC)

- **Context**: Public registration must be impossible; admin routes need strong password hashing, httpOnly/SameSite cookies, and readiness for 2FA and Phase 2 Buyer Portal accounts.
- **Decision**: Use Better Auth backed by Drizzle Postgres tables with `bcryptjs` (cost 12) and `disableSignUp: true`. Every admin page, Server Action, and API handler explicitly calls `requireAdminPageSession()` or `requireAdminApiSession()`.
- **Consequences**: No reliance on middleware alone; schema already includes `buyer_user_id` on `applications` and `placements` for Phase 2 Buyer Portal expansion.

### ADR-004: Cloudinary Signed Direct Uploads & Transformed Delivery

- **Context**: Large high-res pet photos must not transit Vercel serverless body limits, and smartphone EXIF/GPS tags could expose the breeder's home address.
- **Decision**: Server authenticates admin and returns a short-lived signed upload payload with `fl_strip_profile` incoming transformation. Public images are delivered exclusively through transformed URLs with fixed width buckets (`f_auto,q_auto,fl_strip_profile`). Private documents use `authenticated` delivery served via short-lived server-signed URLs.
- **Consequences**: Zero GPS leak risk, predictable transformation credit usage, and strict privacy for vet records and contracts.

### ADR-005: Brevo Transactional Email + React Email Templates + Async `after()`

- **Context**: Family inquiries must never fail or feel slow if email APIs experience downtime, and marketing waitlists must be legally distinct (CAN-SPAM double opt-in).
- **Decision**: Author branded HTML + plain-text templates in React Email, persist every inquiry/application to Postgres first, log to `email_log`, and send asynchronously via `next/server` `after()`. Separate marketing waitlist contacts use Brevo Double Opt-In.
- **Consequences**: Zero lost inquiries, complete audit trail of bounces/deliveries via webhook, and strict compliance with email consent rules.
