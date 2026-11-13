-- Public competitor ad check: the accounts that opened a full result, with the brand site they checked.
CREATE TABLE IF NOT EXISTS "ad_check_lead" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "email" text NOT NULL UNIQUE,
  "url" text NOT NULL DEFAULT '',
  "competitors" jsonb NOT NULL,
  "country" text NOT NULL,
  "runs" integer NOT NULL DEFAULT 1,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "last_run_at" timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE "ad_check_lead" ADD COLUMN IF NOT EXISTS "url" text NOT NULL DEFAULT '';

-- Express writes with the server database connection. Keep lead emails out of
-- Supabase's client-facing Data API.
ALTER TABLE "ad_check_lead" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "ad_check_lead" FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON "ad_check_lead" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON "ad_check_lead" FROM authenticated;
  END IF;
END $$;
