ALTER TABLE creative_ad_link ADD COLUMN IF NOT EXISTS image_hash text;
-- Databases that ran an early 0033 still allow 'hash' instead of 'filename'.
ALTER TABLE creative_ad_link DROP CONSTRAINT IF EXISTS creative_ad_link_method_check;
ALTER TABLE creative_ad_link ADD CONSTRAINT creative_ad_link_method_check
  CHECK (method IN ('filename', 'code', 'manual'));

CREATE TABLE IF NOT EXISTS meta_ad_image_insight_daily (
  brand_id uuid NOT NULL REFERENCES brand(id) ON DELETE CASCADE,
  meta_ad_id text NOT NULL,
  image_hash text NOT NULL,
  date date NOT NULL,
  spend numeric NOT NULL,
  impressions bigint NOT NULL,
  clicks bigint NOT NULL,
  purchases numeric NOT NULL,
  purchase_value numeric NOT NULL,
  synced_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (brand_id, meta_ad_id, image_hash, date)
);

ALTER TABLE meta_ad_image_insight_daily ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON meta_ad_image_insight_daily FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON meta_ad_image_insight_daily FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON meta_ad_image_insight_daily FROM authenticated;
  END IF;
END $$;
