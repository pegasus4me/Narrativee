-- Market trends: searches rising in the brand's category on Google, read once a day.
ALTER TABLE "brand" ADD COLUMN IF NOT EXISTS "trend_terms" jsonb;

CREATE TABLE IF NOT EXISTS "market_trend" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "brand_id" uuid NOT NULL REFERENCES "brand"("id") ON DELETE CASCADE,
  "term" text NOT NULL,
  "query" text NOT NULL,
  -- Percent growth over the window; Google's "Breakout" (over 5000%) is stored as is, with is_breakout.
  "growth" integer NOT NULL CHECK ("growth" >= 0),
  "is_breakout" boolean NOT NULL DEFAULT false,
  "geo" text NOT NULL,
  "url" text NOT NULL,
  "analysis" jsonb,
  "first_seen_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "market_trend_query_idx" ON "market_trend" ("brand_id", "query");
CREATE INDEX IF NOT EXISTS "market_trend_brand_seen_idx" ON "market_trend" ("brand_id", "first_seen_at");

ALTER TABLE "market_trend" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "market_trend" FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON "market_trend" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON "market_trend" FROM authenticated;
  END IF;
END $$;
