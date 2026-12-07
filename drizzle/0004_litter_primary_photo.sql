ALTER TABLE "litters" ADD COLUMN IF NOT EXISTS "primary_photo_id" uuid REFERENCES "media_assets"("id") ON DELETE SET NULL;
