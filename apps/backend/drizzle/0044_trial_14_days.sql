-- New accounts get a 14-day trial instead of 7. Trials already running keep their end date.
ALTER TABLE "user" ALTER COLUMN trial_ends_at SET DEFAULT (now() + interval '336 hours');
