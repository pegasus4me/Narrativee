-- A test set up in the conversation carries its campaign setup (name, objective, platform, markets, dates, offer).
ALTER TABLE "strategist_proposal" ADD COLUMN IF NOT EXISTS "campaign" jsonb;
-- Short answers the team can tap to reply to the strategist's question.
ALTER TABLE "strategist_message" ADD COLUMN IF NOT EXISTS "choices" text[] NOT NULL DEFAULT '{}';
