-- Store breeder-entered puppy age in weeks alongside computed DOB (idempotent)
ALTER TABLE "puppies" ADD COLUMN IF NOT EXISTS "age_weeks" integer;
