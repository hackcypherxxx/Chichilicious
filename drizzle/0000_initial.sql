-- Chichilicious Puppies — Initial PostgreSQL Schema Migration
-- Compatible with Neon Serverless PostgreSQL 16+
-- Backward-compatible, versioned migration. Never edit after merge.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
--> statement-breakpoint
-- Enums
DO $$ BEGIN
  CREATE TYPE "user_role" AS ENUM ('owner', 'admin');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "sex" AS ENUM ('male', 'female');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "coat_type" AS ENUM ('smooth', 'long');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "puppy_status" AS ENUM ('upcoming', 'available', 'reserved', 'placed', 'archived');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "litter_status" AS ENUM ('planned', 'expecting', 'born', 'placed', 'archived');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "media_resource_type" AS ENUM ('image', 'video', 'raw');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "media_delivery_type" AS ENUM ('upload', 'authenticated', 'private');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "health_record_type" AS ENUM ('vaccination', 'deworming', 'vet_check', 'microchip', 'diagnostic', 'other');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "clearance_test_type" AS ENUM ('cardiac', 'patella', 'eye', 'dna_panel', 'other');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "document_category" AS ENUM ('registration', 'health_certificate', 'health_clearance', 'contract', 'vet_record', 'other');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "inquiry_status" AS ENUM ('new', 'contacted', 'closed');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "application_status" AS ENUM ('new', 'contacted', 'interviewed', 'approved', 'waitlisted', 'matched', 'declined');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "placement_status" AS ENUM ('active', 'completed', 'cancelled');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "contract_status" AS ENUM ('pending', 'sent', 'signed');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "delivery_method" AS ENUM ('pickup', 'ground_transport', 'in_cabin_escort');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "email_status" AS ENUM ('queued', 'sent', 'delivered', 'bounced', 'blocked', 'complaint', 'failed');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "doi_status" AS ENUM ('pending', 'confirmed', 'unsubscribed');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
-- Users & Auth
CREATE TABLE IF NOT EXISTS "users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "name" text NOT NULL,
  "email" text NOT NULL,
  "email_verified" boolean NOT NULL DEFAULT false,
  "image" text,
  "role" "user_role" NOT NULL DEFAULT 'admin',
  "two_factor_enabled" boolean NOT NULL DEFAULT false,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "users_email_unique" ON "users" ("email");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "sessions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "token" text NOT NULL,
  "expires_at" timestamptz NOT NULL,
  "ip_address" text,
  "user_agent" text,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "sessions_token_unique" ON "sessions" ("token");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "sessions_user_id_idx" ON "sessions" ("user_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "accounts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "account_id" text NOT NULL,
  "provider_id" text NOT NULL,
  "password" text,
  "access_token" text,
  "refresh_token" text,
  "expires_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "accounts_user_id_idx" ON "accounts" ("user_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "verifications" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "identifier" text NOT NULL,
  "value" text NOT NULL,
  "expires_at" timestamptz NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
-- Media Assets
CREATE TABLE IF NOT EXISTS "media_assets" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "public_id" text NOT NULL,
  "version" integer NOT NULL DEFAULT 1,
  "resource_type" "media_resource_type" NOT NULL DEFAULT 'image',
  "delivery_type" "media_delivery_type" NOT NULL DEFAULT 'upload',
  "width" integer,
  "height" integer,
  "format" text NOT NULL,
  "bytes" integer NOT NULL DEFAULT 0,
  "alt_text" text NOT NULL,
  "caption" text,
  "credit" text,
  "focal_x" real NOT NULL DEFAULT 0.5,
  "focal_y" real NOT NULL DEFAULT 0.4,
  "perceptual_hash" text,
  "folder" text NOT NULL,
  "is_real_inventory_photo" boolean NOT NULL DEFAULT false,
  "is_sample" boolean NOT NULL DEFAULT false,
  "uploaded_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "media_assets_public_id_unique" ON "media_assets" ("public_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "media_assets_perceptual_hash_idx" ON "media_assets" ("perceptual_hash");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "media_assets_folder_idx" ON "media_assets" ("folder");
--> statement-breakpoint
-- Parents
CREATE TABLE IF NOT EXISTS "parents" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "slug" text NOT NULL,
  "name" text NOT NULL,
  "registered_name" text,
  "sex" "sex" NOT NULL,
  "dob" date,
  "coat_type" "coat_type" NOT NULL,
  "coat_color" text NOT NULL,
  "weight_lbs" real,
  "akc_number" text,
  "titles" text,
  "bio" text,
  "primary_photo_id" uuid REFERENCES "media_assets"("id") ON DELETE SET NULL,
  "is_active" boolean NOT NULL DEFAULT true,
  "is_published" boolean NOT NULL DEFAULT false,
  "is_sample" boolean NOT NULL DEFAULT false,
  "deleted_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "parents_slug_unique" ON "parents" ("slug");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "parents_sex_idx" ON "parents" ("sex");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "parents_published_idx" ON "parents" ("is_published", "deleted_at");
--> statement-breakpoint
-- Litters
CREATE TABLE IF NOT EXISTS "litters" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "slug" text NOT NULL,
  "name" text NOT NULL,
  "sire_id" uuid REFERENCES "parents"("id") ON DELETE RESTRICT,
  "dam_id" uuid REFERENCES "parents"("id") ON DELETE RESTRICT,
  "status" "litter_status" NOT NULL DEFAULT 'planned',
  "whelp_date" date,
  "expected_whelp_date" date,
  "expected_go_home_date" date,
  "expected_coat_types" text,
  "expected_colors" text,
  "waitlist_open" boolean NOT NULL DEFAULT true,
  "notes" text,
  "is_published" boolean NOT NULL DEFAULT false,
  "is_sample" boolean NOT NULL DEFAULT false,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "litters_slug_unique" ON "litters" ("slug");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "litters_status_idx" ON "litters" ("status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "litters_sire_dam_idx" ON "litters" ("sire_id", "dam_id");
--> statement-breakpoint
-- Puppies
CREATE TABLE IF NOT EXISTS "puppies" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "slug" text NOT NULL,
  "name" text NOT NULL,
  "litter_id" uuid REFERENCES "litters"("id") ON DELETE SET NULL,
  "sire_id" uuid REFERENCES "parents"("id") ON DELETE RESTRICT,
  "dam_id" uuid REFERENCES "parents"("id") ON DELETE RESTRICT,
  "sex" "sex" NOT NULL,
  "dob" date NOT NULL,
  "coat_type" "coat_type" NOT NULL,
  "coat_color" text NOT NULL,
  "markings" text,
  "current_weight_oz" real,
  "expected_adult_weight_min_lbs" real,
  "expected_adult_weight_max_lbs" real,
  "weight_log" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "personality_notes" text,
  "status" "puppy_status" NOT NULL DEFAULT 'upcoming',
  "is_published" boolean NOT NULL DEFAULT false,
  "fee_enabled" boolean NOT NULL DEFAULT false,
  "placement_fee_cents" integer,
  "deposit_cents" integer,
  "microchip_number" text,
  "go_home_ready_date" date,
  "video_asset_id" uuid REFERENCES "media_assets"("id") ON DELETE SET NULL,
  "is_sample" boolean NOT NULL DEFAULT false,
  "deleted_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "puppies_fee_requires_enabled" CHECK ("placement_fee_cents" IS NULL OR "fee_enabled" = true),
  CONSTRAINT "puppies_fee_non_negative" CHECK ("placement_fee_cents" IS NULL OR "placement_fee_cents" >= 0),
  CONSTRAINT "puppies_deposit_non_negative" CHECK ("deposit_cents" IS NULL OR "deposit_cents" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "puppies_slug_unique" ON "puppies" ("slug");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "puppies_status_idx" ON "puppies" ("status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "puppies_litter_id_idx" ON "puppies" ("litter_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "puppies_published_status_idx" ON "puppies" ("is_published", "status", "deleted_at");
--> statement-breakpoint
-- Trigger: enforce sire_id is male and dam_id is female on both litters and puppies
CREATE OR REPLACE FUNCTION enforce_parent_sex() RETURNS TRIGGER AS $$
DECLARE
  sire_sex "sex";
  dam_sex "sex";
BEGIN
  IF NEW.sire_id IS NOT NULL THEN
    SELECT sex INTO sire_sex FROM parents WHERE id = NEW.sire_id;
    IF sire_sex IS DISTINCT FROM 'male' THEN
      RAISE EXCEPTION 'sire_id must reference a parent with sex = male';
    END IF;
  END IF;

  IF NEW.dam_id IS NOT NULL THEN
    SELECT sex INTO dam_sex FROM parents WHERE id = NEW.dam_id;
    IF dam_sex IS DISTINCT FROM 'female' THEN
      RAISE EXCEPTION 'dam_id must reference a parent with sex = female';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
DROP TRIGGER IF EXISTS litters_enforce_parent_sex ON "litters";
--> statement-breakpoint
CREATE TRIGGER litters_enforce_parent_sex
  BEFORE INSERT OR UPDATE OF sire_id, dam_id ON "litters"
  FOR EACH ROW EXECUTE FUNCTION enforce_parent_sex();
--> statement-breakpoint
DROP TRIGGER IF EXISTS puppies_enforce_parent_sex ON "puppies";
--> statement-breakpoint
CREATE TRIGGER puppies_enforce_parent_sex
  BEFORE INSERT OR UPDATE OF sire_id, dam_id ON "puppies"
  FOR EACH ROW EXECUTE FUNCTION enforce_parent_sex();
--> statement-breakpoint
-- Puppy Photos (unique media_asset_id prevents cross-puppy photo reuse)
CREATE TABLE IF NOT EXISTS "puppy_photos" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "puppy_id" uuid NOT NULL REFERENCES "puppies"("id") ON DELETE CASCADE,
  "media_asset_id" uuid NOT NULL REFERENCES "media_assets"("id") ON DELETE CASCADE,
  "is_primary" boolean NOT NULL DEFAULT false,
  "sort_order" integer NOT NULL DEFAULT 0,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "puppy_photos_media_asset_unique" ON "puppy_photos" ("media_asset_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "puppy_photos_puppy_order_idx" ON "puppy_photos" ("puppy_id", "sort_order");
--> statement-breakpoint
-- Documents
CREATE TABLE IF NOT EXISTS "documents" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "title" text NOT NULL,
  "category" "document_category" NOT NULL DEFAULT 'other',
  "puppy_id" uuid REFERENCES "puppies"("id") ON DELETE CASCADE,
  "parent_id" uuid REFERENCES "parents"("id") ON DELETE CASCADE,
  "media_asset_id" uuid NOT NULL REFERENCES "media_assets"("id") ON DELETE RESTRICT,
  "is_public" boolean NOT NULL DEFAULT false,
  "uploaded_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "documents_puppy_idx" ON "documents" ("puppy_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "documents_parent_idx" ON "documents" ("parent_id");
--> statement-breakpoint
-- Health Records
CREATE TABLE IF NOT EXISTS "health_records" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "puppy_id" uuid NOT NULL REFERENCES "puppies"("id") ON DELETE CASCADE,
  "record_type" "health_record_type" NOT NULL,
  "title" text NOT NULL,
  "record_date" date NOT NULL,
  "next_due_date" date,
  "veterinarian" text,
  "notes" text,
  "document_id" uuid REFERENCES "documents"("id") ON DELETE SET NULL,
  "is_public_summary" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "health_records_puppy_date_idx" ON "health_records" ("puppy_id", "record_date");
--> statement-breakpoint
-- Health Clearances
CREATE TABLE IF NOT EXISTS "health_clearances" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "parent_id" uuid NOT NULL REFERENCES "parents"("id") ON DELETE CASCADE,
  "test_type" "clearance_test_type" NOT NULL,
  "registry" text NOT NULL,
  "result" text NOT NULL,
  "certificate_number" text,
  "tested_date" date NOT NULL,
  "document_id" uuid REFERENCES "documents"("id") ON DELETE SET NULL,
  "is_public" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "health_clearances_parent_idx" ON "health_clearances" ("parent_id");
--> statement-breakpoint
-- Inquiries
CREATE TABLE IF NOT EXISTS "inquiries" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "puppy_id" uuid REFERENCES "puppies"("id") ON DELETE SET NULL,
  "litter_id" uuid REFERENCES "litters"("id") ON DELETE SET NULL,
  "full_name" text NOT NULL,
  "email" text NOT NULL,
  "phone" text,
  "location" text,
  "preferred_contact" text DEFAULT 'email',
  "message" text NOT NULL,
  "status" "inquiry_status" NOT NULL DEFAULT 'new',
  "ip_hash" text,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "inquiries_status_created_idx" ON "inquiries" ("status", "created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "inquiries_puppy_idx" ON "inquiries" ("puppy_id");
--> statement-breakpoint
-- Applications
CREATE TABLE IF NOT EXISTS "applications" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "inquiry_id" uuid REFERENCES "inquiries"("id") ON DELETE SET NULL,
  "puppy_id" uuid REFERENCES "puppies"("id") ON DELETE SET NULL,
  "litter_id" uuid REFERENCES "litters"("id") ON DELETE SET NULL,
  "full_name" text NOT NULL,
  "email" text NOT NULL,
  "phone" text NOT NULL,
  "city_state" text NOT NULL,
  "household_summary" text NOT NULL,
  "experience_with_chihuahuas" text NOT NULL,
  "vet_reference" text,
  "preferred_sex" text,
  "preferred_coat" text,
  "timeline" text,
  "status" "application_status" NOT NULL DEFAULT 'new',
  "internal_notes" text,
  "buyer_user_id" uuid,
  "reviewed_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "applications_status_created_idx" ON "applications" ("status", "created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "applications_puppy_idx" ON "applications" ("puppy_id");
--> statement-breakpoint
-- Placements (at most ONE active/completed placement per puppy)
CREATE TABLE IF NOT EXISTS "placements" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "puppy_id" uuid NOT NULL REFERENCES "puppies"("id") ON DELETE RESTRICT,
  "application_id" uuid REFERENCES "applications"("id") ON DELETE SET NULL,
  "buyer_user_id" uuid,
  "family_name" text NOT NULL,
  "family_email" text NOT NULL,
  "family_phone" text,
  "status" "placement_status" NOT NULL DEFAULT 'active',
  "deposit_cents" integer,
  "deposit_received_at" timestamptz,
  "total_fee_cents" integer,
  "contract_status" "contract_status" NOT NULL DEFAULT 'pending',
  "go_home_date" date,
  "delivery_method" "delivery_method" DEFAULT 'pickup',
  "notes" text,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "placements_one_active_per_puppy"
  ON "placements" ("puppy_id")
  WHERE "status" IN ('active', 'completed');
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "placements_status_idx" ON "placements" ("status");
--> statement-breakpoint
-- Testimonials
CREATE TABLE IF NOT EXISTS "testimonials" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "family_name" text NOT NULL,
  "location" text NOT NULL,
  "puppy_name" text,
  "puppy_id" uuid REFERENCES "puppies"("id") ON DELETE SET NULL,
  "quote" text NOT NULL,
  "photo_asset_id" uuid REFERENCES "media_assets"("id") ON DELETE SET NULL,
  "consent_verified" boolean NOT NULL DEFAULT false,
  "is_approved" boolean NOT NULL DEFAULT false,
  "is_sample" boolean NOT NULL DEFAULT false,
  "deleted_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "testimonials_approved_idx" ON "testimonials" ("is_approved", "consent_verified", "deleted_at");
--> statement-breakpoint
-- Email Log
CREATE TABLE IF NOT EXISTS "email_log" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "recipient_email" text NOT NULL,
  "template_key" text NOT NULL,
  "subject" text NOT NULL,
  "brevo_message_id" text,
  "status" "email_status" NOT NULL DEFAULT 'queued',
  "error_details" text,
  "retry_count" integer NOT NULL DEFAULT 0,
  "related_entity_type" text,
  "related_entity_id" uuid,
  "sent_at" timestamptz,
  "delivered_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "email_log_status_created_idx" ON "email_log" ("status", "created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "email_log_brevo_msg_idx" ON "email_log" ("brevo_message_id");
--> statement-breakpoint
-- Newsletter & Waitlist Consents
CREATE TABLE IF NOT EXISTS "newsletter_consents" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "email" text NOT NULL,
  "full_name" text,
  "list_type" text NOT NULL DEFAULT 'waitlist',
  "double_opt_in_status" "doi_status" NOT NULL DEFAULT 'pending',
  "consent_timestamp" timestamptz NOT NULL DEFAULT now(),
  "confirmed_at" timestamptz,
  "unsubscribed_at" timestamptz,
  "consent_source" text NOT NULL DEFAULT 'website_waitlist',
  "ip_hash" text,
  "brevo_contact_id" text,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "newsletter_consents_email_list_unique" ON "newsletter_consents" ("email", "list_type");
--> statement-breakpoint
-- Site Settings
CREATE TABLE IF NOT EXISTS "site_settings" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "key" text NOT NULL UNIQUE DEFAULT 'default',
  "business_name" text NOT NULL DEFAULT 'Chichilicious Puppies',
  "tagline" text NOT NULL DEFAULT 'Thoughtfully Raised American Chihuahuas',
  "location_display" text NOT NULL DEFAULT '[City, State — Owner to Confirm]',
  "phone" text NOT NULL DEFAULT '[Phone Number — Owner to Confirm]',
  "email" text NOT NULL DEFAULT 'hello@yourdomain.com',
  "response_time" text NOT NULL DEFAULT 'Within 24 to 48 hours',
  "state_license_number" text,
  "akc_kennel_name" text,
  "club_memberships" text,
  "physical_mailing_address" text NOT NULL DEFAULT '[Business Name], [Street Address], [City, State ZIP]',
  "default_deposit_cents" integer,
  "placement_fee_range_note" text NOT NULL DEFAULT '[Owner to enter transparent placement fee range and deposit amount]',
  "deposit_terms_summary" text NOT NULL DEFAULT 'A reservation deposit is accepted only after your application has been approved and we have spoken directly. Deposits apply toward the total placement fee.',
  "included_with_puppy" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "delivery_options" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "hero_media_asset_id" uuid REFERENCES "media_assets"("id") ON DELETE SET NULL,
  "hero_photo_credit" text,
  "legal_disclaimer" text NOT NULL DEFAULT 'Note for site owner: Have all legal policies, placement contracts, and health guarantee terms reviewed by a qualified attorney licensed in your state before publishing.',
  "health_guarantee_md" text,
  "deposit_policy_md" text,
  "delivery_policy_md" text,
  "privacy_policy_md" text,
  "terms_md" text,
  "social_links" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "updated_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
-- Audit Log
CREATE TABLE IF NOT EXISTS "audit_log" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "actor_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "actor_email" text NOT NULL,
  "action" text NOT NULL,
  "entity_type" text NOT NULL,
  "entity_id" uuid NOT NULL,
  "previous_values" jsonb,
  "new_values" jsonb,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "audit_log_entity_idx" ON "audit_log" ("entity_type", "entity_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "audit_log_created_idx" ON "audit_log" ("created_at");
