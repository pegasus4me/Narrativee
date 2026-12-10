-- When monitoring last found each competitor ad still running; research reuses only ads seen recently.
-- Existing rows start at their first sighting, so stale ads are not taken as fresh.
ALTER TABLE competitor_ad ADD COLUMN IF NOT EXISTS last_seen_at timestamptz;
UPDATE competitor_ad SET last_seen_at = first_seen_at WHERE last_seen_at IS NULL;
ALTER TABLE competitor_ad ALTER COLUMN last_seen_at SET DEFAULT now();
ALTER TABLE competitor_ad ALTER COLUMN last_seen_at SET NOT NULL;
