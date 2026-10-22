-- Lets an owner keep generated creatives in their favorites.
ALTER TABLE studio_asset ADD COLUMN IF NOT EXISTS favorited_at timestamptz;
