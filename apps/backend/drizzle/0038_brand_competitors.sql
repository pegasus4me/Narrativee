CREATE TABLE IF NOT EXISTS "brand_competitor" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "brand_id" uuid NOT NULL REFERENCES "brand"("id") ON DELETE CASCADE,
  "name" text NOT NULL CHECK (length(trim("name")) BETWEEN 1 AND 120),
  "meta_page_id" text CHECK ("meta_page_id" ~ '^[0-9]{1,30}$'),
  "domain" text CHECK (length("domain") BETWEEN 3 AND 253),
  "tiktok_handle" text CHECK ("tiktok_handle" ~ '^[A-Za-z0-9_.]{2,24}$'),
  "type" text NOT NULL CHECK ("type" IN ('direct', 'substitute')),
  "source" text NOT NULL CHECK ("source" IN ('agent', 'user')),
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  "archived_at" timestamptz
);
CREATE INDEX IF NOT EXISTS "brand_competitor_brand_idx" ON "brand_competitor" ("brand_id", "created_at");

ALTER TABLE "brand_competitor" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "brand_competitor" FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON "brand_competitor" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON "brand_competitor" FROM authenticated;
  END IF;
END $$;
