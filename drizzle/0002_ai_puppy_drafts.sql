-- Add AI puppy vision draft provenance and generation audit log table (idempotent)
ALTER TABLE "puppies" ADD COLUMN IF NOT EXISTS "ai_draft_metadata" jsonb;
--> statement-breakpoint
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
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ai_generation_logs_created_idx" ON "ai_generation_logs" ("created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ai_generation_logs_puppy_idx" ON "ai_generation_logs" ("puppy_id");
