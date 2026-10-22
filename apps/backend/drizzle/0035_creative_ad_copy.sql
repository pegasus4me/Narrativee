-- Meta primary text, headline and call to action written with each generated creative.
ALTER TABLE studio_asset ADD COLUMN IF NOT EXISTS ad_copy jsonb;
