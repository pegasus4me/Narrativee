CREATE TABLE IF NOT EXISTS meta_connection (
  brand_id uuid PRIMARY KEY REFERENCES brand(id) ON DELETE CASCADE,
  meta_user_id text NOT NULL,
  meta_user_name text NOT NULL,
  encrypted_access_token text NOT NULL,
  expires_at timestamptz NOT NULL,
  ad_account_id text,
  ad_account_name text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS meta_oauth_state (
  state_hash text PRIMARY KEY,
  brand_id uuid NOT NULL REFERENCES brand(id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz
);
CREATE INDEX IF NOT EXISTS meta_oauth_state_brand_idx ON meta_oauth_state(brand_id);
CREATE INDEX IF NOT EXISTS meta_oauth_state_user_idx ON meta_oauth_state(user_id);
CREATE INDEX IF NOT EXISTS meta_oauth_state_expiry_idx ON meta_oauth_state(expires_at);

ALTER TABLE meta_connection ENABLE ROW LEVEL SECURITY;
ALTER TABLE meta_oauth_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON meta_connection, meta_oauth_state FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON meta_connection, meta_oauth_state FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON meta_connection, meta_oauth_state FROM authenticated;
  END IF;
END $$;
