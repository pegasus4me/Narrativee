-- The ads the server makes from a finished run's approved angles, by angle ID: queued, running, done or failed.
ALTER TABLE creative_run ADD COLUMN IF NOT EXISTS angle_ads jsonb NOT NULL DEFAULT '{}'::jsonb;
DO $$ BEGIN
  ALTER TABLE creative_run ADD CONSTRAINT creative_run_angle_ads_object_check
    CHECK (jsonb_typeof(angle_ads) = 'object');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

