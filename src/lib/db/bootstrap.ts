import "server-only";
import path from "node:path";
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/neon-http/migrator";
import { getDb, isDatabaseConfigured, schema } from "./index";
import { logger } from "@/lib/logger";

const globalForDbInit = globalThis as unknown as {
  __chichiliciousDbInitDone?: boolean;
  __chichiliciousDbInitPromise?: Promise<void> | null;
};

/**
 * Ensures the configured PostgreSQL database has:
 * 1) All Drizzle migrations applied (when tables are not yet created),
 * 2) Better Auth v1.7 account columns present, and
 * 3) Initial Owner account + default site_settings row seeded when ADMIN_INITIAL_EMAIL is set.
 *
 * Runs at most once per server process with zero per-request overhead once complete.
 */
export async function ensureDatabaseInitialized(): Promise<void> {
  if (!isDatabaseConfigured() || globalForDbInit.__chichiliciousDbInitDone) {
    return;
  }

  if (globalForDbInit.__chichiliciousDbInitPromise) {
    return globalForDbInit.__chichiliciousDbInitPromise;
  }

  globalForDbInit.__chichiliciousDbInitPromise = (async () => {
    try {
      const db = getDb();

      // 1. Fast single-roundtrip readiness probe (skips all DDL/seed queries when already migrated)
      const regRes = await db.execute(
        sql`SELECT
          to_regclass('public.puppies') AS puppies_tbl,
          to_regclass('public.accounts') AS accounts_tbl,
          to_regclass('public.ai_generation_logs') AS ai_logs_tbl,
          EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'puppies' AND column_name = 'age_weeks'
          ) AS has_age_weeks,
          EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'litters' AND column_name = 'primary_photo_id'
          ) AS has_litter_photo,
          EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'accounts' AND column_name = 'id_token'
          ) AS has_auth_cols`
      );
      const row = (regRes.rows?.[0] ?? (Array.isArray(regRes) ? regRes[0] : null)) as
        | {
            puppies_tbl?: string | null;
            accounts_tbl?: string | null;
            ai_logs_tbl?: string | null;
            has_age_weeks?: boolean;
            has_litter_photo?: boolean;
            has_auth_cols?: boolean;
          }
        | undefined;

      if (
        row?.puppies_tbl &&
        row?.accounts_tbl &&
        row?.ai_logs_tbl &&
        row?.has_age_weeks &&
        row?.has_litter_photo &&
        row?.has_auth_cols
      ) {
        globalForDbInit.__chichiliciousDbInitDone = true;
        return;
      }

      if (!row?.puppies_tbl || !row?.accounts_tbl) {
        logger.info("db.auto_migrate_start");
        await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
        logger.info("db.auto_migrate_complete");
      } else {
        // Ensure Better Auth v1.7 columns, AI draft columns, and litter primary photo column exist
        await db.execute(sql`
          ALTER TABLE "accounts"
            ADD COLUMN IF NOT EXISTS "id_token" text,
            ADD COLUMN IF NOT EXISTS "access_token_expires_at" timestamptz,
            ADD COLUMN IF NOT EXISTS "refresh_token_expires_at" timestamptz,
            ADD COLUMN IF NOT EXISTS "scope" text
        `);
        await db.execute(sql`
          ALTER TABLE "puppies"
            ADD COLUMN IF NOT EXISTS "ai_draft_metadata" jsonb,
            ADD COLUMN IF NOT EXISTS "age_weeks" integer
        `);
        await db.execute(sql`
          ALTER TABLE "litters"
            ADD COLUMN IF NOT EXISTS "primary_photo_id" uuid REFERENCES "media_assets"("id") ON DELETE SET NULL
        `);
        await db.execute(sql`
          CREATE TABLE IF NOT EXISTS "ai_generation_logs" (
            "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            "actor_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
            "actor_email" text NOT NULL,
            "puppy_id" uuid REFERENCES "puppies"("id") ON DELETE SET NULL,
            "model" text NOT NULL,
            "status" text NOT NULL,
            "latency_ms" integer,
            "error_message" text,
            "output_summary" jsonb,
            "created_at" timestamptz NOT NULL DEFAULT now()
          )
        `);
      }

      // 2. Ensure initial owner admin account exists if configured in .env
      const email = process.env.ADMIN_INITIAL_EMAIL?.trim().toLowerCase();
      const password = process.env.ADMIN_INITIAL_PASSWORD;
      const name = process.env.ADMIN_INITIAL_NAME?.trim() || "Chichilicious";

      if (email && password && password.length >= 8) {
        const existing = await db.query.users.findFirst({
          where: eq(schema.users.email, email),
        });

        if (!existing) {
          const passwordHash = await bcrypt.hash(password, 12);
          const [created] = await db
            .insert(schema.users)
            .values({
              email,
              name,
              role: "owner",
              emailVerified: true,
            })
            .returning();

          if (created) {
            await db.insert(schema.accounts).values({
              userId: created.id,
              accountId: created.id,
              providerId: "credential",
              password: passwordHash,
            });
            logger.info("db.auto_seeded_admin", { email });
          }
        }
      }

      // 3. Ensure default site_settings row exists
      await db.insert(schema.siteSettings).values({ key: "default" }).onConflictDoNothing();

      globalForDbInit.__chichiliciousDbInitDone = true;
    } catch (err) {
      logger.warn("db.auto_init_warning", {
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      globalForDbInit.__chichiliciousDbInitPromise = null;
    }
  })();

  return globalForDbInit.__chichiliciousDbInitPromise;
}
