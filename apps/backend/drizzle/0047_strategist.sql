-- The autopilot strategist: one review a day per monitored brand, and the test proposals it writes.
CREATE TABLE IF NOT EXISTS "strategist_review" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "brand_id" uuid NOT NULL REFERENCES "brand"("id") ON DELETE CASCADE,
  -- What changed since the last review, or why there is nothing worth a test today.
  "note" text NOT NULL,
  -- The running strategy after this review: summary, what was learned, what to watch.
  "strategy" jsonb NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "strategist_review_brand_idx" ON "strategist_review" ("brand_id", "created_at" DESC);

CREATE TABLE IF NOT EXISTS "strategist_proposal" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "brand_id" uuid NOT NULL REFERENCES "brand"("id") ON DELETE CASCADE,
  "review_id" uuid NOT NULL REFERENCES "strategist_review"("id") ON DELETE CASCADE,
  "product_id" uuid REFERENCES "brand_product"("id") ON DELETE SET NULL,
  "title" text NOT NULL CHECK (length(trim("title")) BETWEEN 1 AND 100),
  "angle" text NOT NULL,
  "why_now" text NOT NULL,
  "hypothesis" text NOT NULL,
  "win_signal" text NOT NULL,
  -- The monitoring findings it rests on: [{eventId, feed, label, url}].
  "evidence" jsonb NOT NULL,
  "status" text NOT NULL DEFAULT 'open' CHECK ("status" IN ('open', 'started', 'dismissed')),
  "campaign_id" uuid REFERENCES "studio_campaign"("id") ON DELETE SET NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "decided_at" timestamptz
);
CREATE INDEX IF NOT EXISTS "strategist_proposal_brand_idx" ON "strategist_proposal" ("brand_id", "status", "created_at" DESC);

ALTER TABLE "strategist_review" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "strategist_proposal" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "strategist_review" FROM PUBLIC;
REVOKE ALL ON "strategist_proposal" FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON "strategist_review" FROM anon;
    REVOKE ALL ON "strategist_proposal" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON "strategist_review" FROM authenticated;
    REVOKE ALL ON "strategist_proposal" FROM authenticated;
  END IF;
END $$;
