CREATE TABLE IF NOT EXISTS studio_campaign (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  brand_id uuid NOT NULL REFERENCES brand(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 100),
  created_at timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS studio_campaign_user_idx ON studio_campaign(user_id);
CREATE INDEX IF NOT EXISTS studio_campaign_brand_idx ON studio_campaign(brand_id);
CREATE UNIQUE INDEX IF NOT EXISTS studio_campaign_owner_idx ON studio_campaign(id, brand_id, user_id);

ALTER TABLE studio_project ADD COLUMN IF NOT EXISTS campaign_id uuid;
CREATE INDEX IF NOT EXISTS studio_project_campaign_idx ON studio_project(campaign_id);
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'studio_project_campaign_fk' AND conrelid = 'studio_project'::regclass) THEN
    ALTER TABLE studio_project ADD CONSTRAINT studio_project_campaign_fk
      FOREIGN KEY (campaign_id, brand_id, user_id) REFERENCES studio_campaign(id, brand_id, user_id);
  END IF;
END $$;

ALTER TABLE studio_campaign ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON studio_campaign FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON studio_campaign FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON studio_campaign FROM authenticated;
  END IF;
END $$;
