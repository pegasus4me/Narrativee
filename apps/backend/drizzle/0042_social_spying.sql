-- Social spying: viral TikToks from competitors and the brand's category, with their decoded hook and comment insight.
CREATE TABLE IF NOT EXISTS "social_find" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "brand_id" uuid NOT NULL REFERENCES "brand"("id") ON DELETE CASCADE,
  "competitor_id" uuid REFERENCES "brand_competitor"("id") ON DELETE SET NULL,
  "platform" text NOT NULL CHECK ("platform" IN ('tiktok')),
  "post_id" text NOT NULL CHECK ("post_id" ~ '^[0-9]{1,30}$'),
  "source" text NOT NULL CHECK ("source" IN ('competitor', 'category')),
  "post" jsonb NOT NULL,
  "insight" jsonb NOT NULL,
  "first_seen_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "social_find_brand_post_idx" ON "social_find" ("brand_id", "platform", "post_id");
CREATE INDEX IF NOT EXISTS "social_find_brand_seen_idx" ON "social_find" ("brand_id", "first_seen_at");

ALTER TABLE "social_find" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "social_find" FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON "social_find" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON "social_find" FROM authenticated;
  END IF;
END $$;
