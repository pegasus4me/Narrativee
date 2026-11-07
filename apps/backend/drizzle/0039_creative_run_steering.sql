-- Directions the user sends to a research run from the Studio panel, oldest first.
ALTER TABLE creative_run ADD COLUMN IF NOT EXISTS steering jsonb NOT NULL DEFAULT '[]'::jsonb;
DO $$ BEGIN
  ALTER TABLE creative_run ADD CONSTRAINT creative_run_steering_array_check
    CHECK (jsonb_typeof(steering) = 'array');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
