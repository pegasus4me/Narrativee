ALTER TABLE studio_project
  ADD COLUMN IF NOT EXISTS workflow_enabled boolean NOT NULL DEFAULT false;
