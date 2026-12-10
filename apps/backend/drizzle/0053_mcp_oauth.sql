-- OAuth clients and tokens for the Narrativee MCP server (Better Auth mcp plugin).
-- Claude registers itself as a client, the user signs in, and the token identifies the user on /mcp.
CREATE TABLE IF NOT EXISTS "oauth_application" (
  "id" text PRIMARY KEY,
  "name" text NOT NULL,
  "icon" text,
  "metadata" text,
  "clientId" text NOT NULL UNIQUE,
  "clientSecret" text,
  "redirectUrls" text NOT NULL,
  "type" text NOT NULL,
  "disabled" boolean DEFAULT false,
  "userId" text REFERENCES "user"("id") ON DELETE CASCADE,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "oauth_application_user_idx" ON "oauth_application" ("userId");

CREATE TABLE IF NOT EXISTS "oauth_access_token" (
  "id" text PRIMARY KEY,
  "accessToken" text NOT NULL UNIQUE,
  "refreshToken" text NOT NULL UNIQUE,
  "accessTokenExpiresAt" timestamp NOT NULL,
  "refreshTokenExpiresAt" timestamp NOT NULL,
  "clientId" text NOT NULL REFERENCES "oauth_application"("clientId") ON DELETE CASCADE,
  "userId" text REFERENCES "user"("id") ON DELETE CASCADE,
  "scopes" text NOT NULL,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "oauth_access_token_client_idx" ON "oauth_access_token" ("clientId");
CREATE INDEX IF NOT EXISTS "oauth_access_token_user_idx" ON "oauth_access_token" ("userId");

CREATE TABLE IF NOT EXISTS "oauth_consent" (
  "id" text PRIMARY KEY,
  "clientId" text NOT NULL REFERENCES "oauth_application"("clientId") ON DELETE CASCADE,
  "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "scopes" text NOT NULL,
  "consentGiven" boolean NOT NULL,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "oauth_consent_client_idx" ON "oauth_consent" ("clientId");
CREATE INDEX IF NOT EXISTS "oauth_consent_user_idx" ON "oauth_consent" ("userId");

DO $$
DECLARE name text;
BEGIN
  FOREACH name IN ARRAY ARRAY['oauth_application', 'oauth_access_token', 'oauth_consent'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', name);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC', name);
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
      EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon', name);
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
      EXECUTE format('REVOKE ALL ON TABLE public.%I FROM authenticated', name);
    END IF;
  END LOOP;
END $$;
