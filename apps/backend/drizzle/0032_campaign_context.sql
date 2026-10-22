ALTER TABLE studio_campaign
  ADD COLUMN IF NOT EXISTS context jsonb NOT NULL DEFAULT '{}'::jsonb
  CONSTRAINT studio_campaign_context_object_check CHECK (jsonb_typeof(context) = 'object');
