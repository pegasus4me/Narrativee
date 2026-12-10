-- Brand listening: what people say about the brand on its own socials, Trustpilot and Reddit.
ALTER TABLE "brand" ADD COLUMN IF NOT EXISTS "social_handles" jsonb;

CREATE TABLE IF NOT EXISTS "brand_mention" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "brand_id" uuid NOT NULL REFERENCES "brand"("id") ON DELETE CASCADE,
  "source" text NOT NULL CHECK ("source" IN ('instagram', 'tiktok', 'trustpilot', 'reddit')),
  "external_id" text NOT NULL,
  "url" text NOT NULL,
  "text" text NOT NULL,
  "rating" integer CHECK ("rating" BETWEEN 1 AND 5),
  "likes" integer NOT NULL DEFAULT 0,
  "context" text,
  "published_at" timestamptz,
  "analysis" jsonb,
  "first_seen_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "brand_mention_source_idx" ON "brand_mention" ("brand_id", "source", "external_id");
CREATE INDEX IF NOT EXISTS "brand_mention_brand_seen_idx" ON "brand_mention" ("brand_id", "first_seen_at");

ALTER TABLE "brand_mention" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "brand_mention" FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON "brand_mention" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON "brand_mention" FROM authenticated;
  END IF;
END $$;
