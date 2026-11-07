-- Uploads and ad references imported into a project are not generated creatives; the library skips them.
ALTER TABLE IF EXISTS studio_asset ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'generated';
DO $$ BEGIN
  ALTER TABLE IF EXISTS studio_asset ADD CONSTRAINT studio_asset_source_check
    CHECK (source IN ('generated', 'upload'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
