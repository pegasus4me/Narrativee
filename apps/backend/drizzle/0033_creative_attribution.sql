CREATE TABLE IF NOT EXISTS creative_ad_link (
  asset_id uuid NOT NULL REFERENCES studio_asset(id) ON DELETE CASCADE,
  brand_id uuid NOT NULL REFERENCES brand(id) ON DELETE CASCADE,
  meta_ad_id text NOT NULL,
  method text NOT NULL CONSTRAINT creative_ad_link_method_check CHECK (method IN ('filename', 'code', 'manual')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (asset_id, meta_ad_id)
);
CREATE INDEX IF NOT EXISTS creative_ad_link_brand_idx ON creative_ad_link(brand_id);

CREATE TABLE IF NOT EXISTS meta_ad_insight_daily (
  brand_id uuid NOT NULL REFERENCES brand(id) ON DELETE CASCADE,
  meta_ad_id text NOT NULL,
  date date NOT NULL,
  ad_name text NOT NULL,
  currency text NOT NULL,
  spend numeric NOT NULL,
  impressions bigint NOT NULL,
  clicks bigint NOT NULL,
  purchases numeric NOT NULL,
  purchase_value numeric NOT NULL,
  attribution_setting text,
  synced_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (brand_id, meta_ad_id, date)
);

ALTER TABLE creative_ad_link ENABLE ROW LEVEL SECURITY;
ALTER TABLE meta_ad_insight_daily ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON creative_ad_link, meta_ad_insight_daily FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON creative_ad_link, meta_ad_insight_daily FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON creative_ad_link, meta_ad_insight_daily FROM authenticated;
  END IF;
END $$;
