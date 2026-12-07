# Chichilicious Puppies — Warm Luxury Editorial Website & Admin Dashboard

Production-ready American Chihuahua breeder website and administration dashboard built with **Next.js (App Router)**, **React**, **TypeScript (strict mode)**, **Tailwind CSS**, **Drizzle ORM + Neon Serverless PostgreSQL**, **Better Auth**, **Cloudinary**, and **Brevo**.

---

## 1. Quick Start (Local Development)

```bash
# 1. Install dependencies (exact pinned versions)
npm ci

# 2. Configure environment variables
cp .env.example .env.local
# Edit .env.local with Neon, Cloudinary, and Brevo credentials (optional for local preview mode)

# 3. Run database migrations (requires DATABASE_URL_UNPOOLED)
npm run db:migrate

# 4. Bootstrap the first Owner admin user from env vars
npm run db:create-admin

# 5. (Optional, local/preview ONLY — blocked in production) Seed clearly labeled [SAMPLE] data
npm run db:seed

# 6. Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the public site and [http://localhost:3000/admin](http://localhost:3000/admin) for the Admin Dashboard.

---

## 2. NPM Scripts

| Script                    | Purpose                                                                              |
| :------------------------ | :----------------------------------------------------------------------------------- |
| `npm run dev`             | Start local Next.js dev server                                                       |
| `npm run build`           | Production build                                                                     |
| `npm run typecheck`       | Strict TypeScript check (`tsc --noEmit`)                                             |
| `npm run lint`            | ESLint check (strict, `no-explicit-any`)                                             |
| `npm run format:check`    | Prettier format verification                                                         |
| `npm run test`            | Vitest unit & service tests (contrast, EXIF stripping, Brevo, duplicate photo guard) |
| `npm run test:e2e`        | Playwright E2E + Axe-core WCAG 2.2 AA accessibility suite                            |
| `npm run db:generate`     | Generate new Drizzle SQL migration                                                   |
| `npm run db:migrate`      | Apply versioned SQL migrations via `DATABASE_URL_UNPOOLED`                           |
| `npm run db:create-admin` | Create initial Owner admin user from `ADMIN_INITIAL_*` env vars                      |
| `npm run db:seed`         | Insert clearly labeled `[SAMPLE]` preview records (hard-blocked in production)       |

---

## 3. Environment Variables & Environments

See [`.env.example`](./.env.example) for the complete list validated at startup via `@t3-oss/env-nextjs` + Zod (`src/lib/env.ts`).

| Environment     | Neon Database                   | Cloudinary Folder Prefix       | Brevo Configuration                             |
| :-------------- | :------------------------------ | :----------------------------- | :---------------------------------------------- |
| `local`         | Local/Dev Neon branch           | `chichilicious/local/...`      | Optional (logs simulated sends safely if unset) |
| `preview` (PRs) | Ephemeral Neon PR branch        | `chichilicious/preview/...`    | Sandbox / staging sender                        |
| `production`    | Main Neon branch (PITR enabled) | `chichilicious/production/...` | Authenticated production sending domain         |

---

## 4. Brevo Email & DNS Authentication Setup

Emails are built with **React Email** (`src/lib/brevo/templates.tsx`) in the Warm Luxury Editorial palette, rendered to both HTML and plain text, and dispatched via Brevo's v3 transactional API (`src/lib/brevo/client.ts`).

### Required DNS Records for Domain Authentication

Authenticate your sending domain (e.g., `yourdomain.com`) in **Brevo → Senders & IP → Domains** by adding:

1. **SPF (`TXT` on `@`)**:
   ```
   v=spf1 include:spf.brevo.com ~all
   ```
2. **DKIM (`TXT` on `mail._domainkey` / `brevo1._domainkey` + `brevo2._domainkey`)**:
   Copy the exact CNAME/TXT values generated in your Brevo dashboard.
3. **DMARC (`TXT` on `_dmarc`)**:
   ```
   v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com; pct=100; adkim=s; aspf=s
   ```
4. **Brevo Webhook**:
   Configure **Transactional → Settings → Webhook** pointing to:
   ```
   https://yourdomain.com/api/webhooks/brevo?secret=<BREVO_WEBHOOK_SECRET>
   ```
   Events to enable: `request`, `delivered`, `hard_bounce`, `soft_bounce`, `blocked`, `spam`, `invalid_email`.

### Brevo Plan Limits & Graceful Degradation

- **Free plan**: 300 transactional emails/day. **Starter plan**: 5,000+/month.
- **Graceful degradation**: Inquiries and applications are ALWAYS persisted to PostgreSQL **first**, before attempting Brevo delivery inside `next/server` `after()`. On HTTP 429 or 5xx, the client retries 3 times with exponential backoff. If delivery still fails, the row in `email_log` is marked `failed` with error details, triggering a visible alert banner in the Admin Dashboard so no family message is ever lost.

---

## 5. Cloudinary Configuration & EXIF Privacy

- Create a **Signed** upload preset named `chichilicious_signed_preset` (never unsigned).
- Folder hierarchy: `chichilicious/{env}/puppies/{slug}`, `.../parents/{slug}`, `.../site`, `.../documents/private`, `.../documents/public`.
- **Privacy (EXIF/GPS Stripping)**:
  1. Signed uploads include incoming transformation `c_limit,w_2400,h_2400,fl_strip_profile` so GPS coordinates from breeder phones are stripped on ingest.
  2. Delivery URLs (`src/lib/cloudinary/url.ts`) ONLY serve transformed derivatives with `f_auto,q_auto:good,fl_strip_profile,c_fill` and widths snapped strictly to `[320, 480, 640, 800, 1200, 1600]` (preventing unbounded plan transformation credit usage).
- **Private Documents**: Uploaded with `type=authenticated` and served exclusively via `/api/documents/[id]/download`, which checks admin authorization and issues a 5-minute signed URL.

---

## 6. Backups & Disaster Recovery

1. **PostgreSQL (Neon)**: Enable Neon Point-in-Time Recovery (PITR) on production branch (7–30 day history). To restore: create a branch from a timestamp prior to the incident in Neon Console, verify data via `psql`/Drizzle Studio, and promote or swap `DATABASE_URL`.
2. **Cloudinary Media**: Schedule a monthly export of `media_assets` metadata from Postgres plus Cloudinary Admin API bulk archive backup to cold object storage (S3/R2).

---

## 7. Needed From the Owner (Before Production Launch)

No business facts, credentials, or testimonials have been fabricated. Please provide and enter the following in **Admin → Settings / Content** before launch:

- [ ] **Business Location**: Public City & State display
- [ ] **Direct Contact**: Verified business phone number, contact email, and physical mailing address (required for CAN-SPAM email footers)
- [ ] **Sending Domain**: Custom domain DNS access to authenticate Brevo (SPF, DKIM, DMARC)
- [ ] **Credentials (if applicable)**: State Breeder License number, AKC Kennel Name, and club memberships
- [ ] **Pricing & Deposit Terms**: Transparent placement fee range, standard reservation deposit amount, and refund/transfer terms
- [ ] **Legal Review**: Have Privacy Policy, Terms of Use, Health Guarantee, Deposit Policy, and Delivery Policy reviewed by an attorney licensed in your state
- [ ] **Photography**: High-resolution, daylight editorial portrait for the Hero slot (with photo credit), real Parent portraits + official OFA/DNA certificates, and real individual Puppy portraits
- [ ] **Verified Testimonials**: Written family consent + quotes from real past families
