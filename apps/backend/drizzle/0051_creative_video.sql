-- A short video animated from a generated static creative; deleting the image removes its videos.
ALTER TABLE IF EXISTS studio_asset ADD COLUMN IF NOT EXISTS animated_from uuid REFERENCES studio_asset(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS studio_asset_animated_from_idx ON studio_asset (animated_from);
