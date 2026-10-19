import { pool } from "../auth/auth";

export async function recoverInterruptedScans(analysisId?: string) {
  const result = await pool.query(
    `UPDATE site_analysis AS analysis SET
      status = CASE WHEN diagnosis IS NOT NULL
        THEN 'awaiting_competitor_confirmation' ELSE 'failed' END,
      progress = CASE WHEN diagnosis IS NOT NULL THEN 100 ELSE progress END,
      competitor_candidates = CASE WHEN diagnosis IS NOT NULL
        THEN COALESCE(competitor_candidates, '[]'::jsonb) ELSE competitor_candidates END,
      error = CASE WHEN diagnosis IS NOT NULL
        THEN 'Competitor research was interrupted. Your brand diagnosis is saved. You can add competitors or continue to Studio.'
        ELSE 'The website scan was interrupted. Please retry the scan.' END,
      updated_at = now()
    WHERE ($1::uuid IS NULL OR analysis.id = $1)
      AND status IN ('queued', 'scraping', 'synthesizing', 'discovering_competitors')
      AND updated_at < now() - interval '10 minutes'
      AND NOT EXISTS (
        SELECT 1 FROM billable_operation AS operation
        WHERE operation.user_id = analysis.user_id
          AND operation.action = 'research'
          AND (operation.request_key = 'research:' || analysis.id::text
            OR operation.request_key LIKE 'research:' || analysis.id::text || ':retry:%')
          AND operation.status = 'running'
          AND operation.heartbeat_at >= now() - interval '10 minutes'
      )`,
    [analysisId ?? null],
  );
  return result.rowCount ?? 0;
}
