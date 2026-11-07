-- Lets an owner share a campaign read-only through an unguessable link; NULL means not shared.
ALTER TABLE studio_campaign ADD COLUMN IF NOT EXISTS share_token text;
CREATE UNIQUE INDEX IF NOT EXISTS studio_campaign_share_token_idx ON studio_campaign (share_token);
