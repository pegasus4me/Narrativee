-- Autopilot competitor spying: the brand opts in, a daily task stores each competitor ad the first time it is seen.
ALTER TABLE IF EXISTS brand ADD COLUMN IF NOT EXISTS competitor_spying boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS "competitor_ad" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "brand_id" uuid NOT NULL REFERENCES "brand"("id") ON DELETE CASCADE,
  "competitor_id" uuid NOT NULL REFERENCES "brand_competitor"("id") ON DELETE CASCADE,
  "meta_ad_id" text NOT NULL CHECK ("meta_ad_id" ~ '^[0-9]{1,30}$'),
  "ad" jsonb NOT NULL,
  "first_seen_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "competitor_ad_competitor_meta_idx" ON "competitor_ad" ("competitor_id", "meta_ad_id");
CREATE INDEX IF NOT EXISTS "competitor_ad_brand_seen_idx" ON "competitor_ad" ("brand_id", "first_seen_at");

ALTER TABLE "competitor_ad" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "competitor_ad" FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON "competitor_ad" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON "competitor_ad" FROM authenticated;
  END IF;
END $$;
