-- A campaign targets several countries: the single "market" becomes a "markets" list.
UPDATE studio_campaign
SET context = (context - 'market') || CASE
    WHEN jsonb_typeof(context->'market') = 'string'
    THEN jsonb_build_object('markets', jsonb_build_array(context->'market'))
    ELSE '{}'::jsonb
  END
WHERE context ? 'market';
UPDATE creative_run
SET context = (context - 'market') || CASE
    WHEN jsonb_typeof(context->'market') = 'string'
    THEN jsonb_build_object('markets', jsonb_build_array(context->'market'))
    ELSE '{}'::jsonb
  END
WHERE context ? 'market';
