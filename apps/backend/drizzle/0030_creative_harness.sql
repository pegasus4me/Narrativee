CREATE TABLE IF NOT EXISTS creative_run (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES studio_project(id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  objective text NOT NULL CHECK (length(trim(objective)) BETWEEN 10 AND 2000),
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','running','awaiting_review','completed','stopped','failed')),
  context jsonb NOT NULL,
  checkpoint jsonb NOT NULL DEFAULT '{}',
  decisions jsonb NOT NULL DEFAULT '{}',
  budget_micro integer NOT NULL CHECK (budget_micro BETWEEN 10000 AND 1000000),
  worker_token uuid,
  lease_until timestamptz,
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS creative_run_project_idx ON creative_run(project_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS creative_run_active_idx ON creative_run(project_id)
  WHERE status IN ('queued','running','awaiting_review');
ALTER TABLE creative_run ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON creative_run FROM PUBLIC;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON creative_run FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON creative_run FROM authenticated;
  END IF;
END $$;
