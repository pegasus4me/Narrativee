-- New trials get $20 of credits (2,000 at $0.01) instead of 400.
ALTER TABLE "user" ALTER COLUMN trial_credits_remaining SET DEFAULT 2000;

-- 0021 replays on startup and may initialize a new trial at the old 80-credit allowance.
UPDATE credit_bucket AS bucket
SET allowance = 20000000
FROM "user" AS account
WHERE bucket.id = 'trial:' || account.id
  AND account.trial_credits_remaining = 2000
  AND bucket.allowance = 800000
  AND bucket.spent = 0
  AND bucket.reserved = 0;
