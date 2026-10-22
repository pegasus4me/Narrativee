ALTER TABLE studio_campaign
  ADD COLUMN IF NOT EXISTS goal text
  CONSTRAINT studio_campaign_goal_check CHECK (goal IN ('sales', 'launch', 'leads', 'awareness'));
