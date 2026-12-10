-- The brand's conversation with its strategist from the home prompt bar.
CREATE TABLE IF NOT EXISTS "strategist_message" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "brand_id" uuid NOT NULL REFERENCES "brand"("id") ON DELETE CASCADE,
  "role" text NOT NULL CHECK ("role" IN ('brand', 'strategist')),
  "content" text NOT NULL CHECK (length("content") BETWEEN 1 AND 4000),
  -- The test this reply proposed, when it proposed one.
  "proposal_id" uuid REFERENCES "strategist_proposal"("id") ON DELETE SET NULL,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "strategist_message_brand_idx" ON "strategist_message" ("brand_id", "created_at" DESC);

-- A test proposed in the conversation has no daily review behind it.
ALTER TABLE "strategist_proposal" ALTER COLUMN "review_id" DROP NOT NULL;

ALTER TABLE "strategist_message" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "strategist_message" FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON "strategist_message" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON "strategist_message" FROM authenticated;
  END IF;
END $$;
