import { randomUUID } from "node:crypto";
import { pool } from "../../auth/auth";
import { estimateCompetitorSpend } from "./ad-spend-estimate";
import {
  initialState,
  type HarnessState,
  type HarnessContext,
} from "./harness.schema";

export type HarnessStatus =
  | "queued"
  | "running"
  | "awaiting_review"
  | "completed"
  | "stopped"
  | "failed";
export type HarnessRun = {
  id: string;
  project_id: string;
  user_id: string;
  objective: string;
  status: HarnessStatus;
  lease_until: Date | null;
  context: HarnessContext;
  checkpoint: HarnessState;
  decisions: Record<
    string,
    { decision: "approved" | "rejected"; feedback: string }
  >;
  budget_micro: number;
  error: string | null;
  created_at: Date;
  updated_at: Date;
};

export async function latestRun(projectId: string, userId: string) {
  const { rows } = await pool.query<HarnessRun>(
    "SELECT * FROM creative_run WHERE project_id=$1 AND user_id=$2 ORDER BY created_at DESC, id DESC LIMIT 1",
    [projectId, userId],
  );
  return rows[0] ?? null;
}
export async function createRun(
  projectId: string,
  userId: string,
  objective: string,
  context: HarnessContext,
  budgetMicro: number,
) {
  const connection = await pool.connect();
  try {
    await connection.query("BEGIN");
    const {
      rows: [project],
    } = await connection.query(
      "SELECT product_id FROM studio_project WHERE id=$1 AND user_id=$2 FOR UPDATE",
      [projectId, userId],
    );
    if (!project || project.product_id !== context.product.id)
      throw new Error(
        "The selected product changed. Reload before launching research.",
      );
    const {
      rows: [active],
    } = await connection.query<HarnessRun>(
      "SELECT * FROM creative_run WHERE project_id=$1 AND status IN ('queued','running','awaiting_review')",
      [projectId],
    );
    if (active) {
      await connection.query("COMMIT");
      return active;
    }
    const {
      rows: [run],
    } = await connection.query<HarnessRun>(
      "INSERT INTO creative_run(project_id,user_id,objective,context,checkpoint,budget_micro) VALUES($1,$2,$3,$4,$5,$6) RETURNING *",
      [
        projectId,
        userId,
        objective,
        JSON.stringify(context),
        JSON.stringify(initialState()),
        budgetMicro,
      ],
    );
    await connection.query(
      "UPDATE studio_project SET workflow_enabled=true WHERE id=$1",
      [projectId],
    );
    await connection.query("COMMIT");
    return run!;
  } catch (error) {
    await connection.query("ROLLBACK");
    throw error;
  } finally {
    connection.release();
  }
}
export async function claimRun(id: string) {
  const token = randomUUID();
  const {
    rows: [run],
  } = await pool.query<HarnessRun>(
    `UPDATE creative_run SET status='running',worker_token=$2,lease_until=now()+interval '90 seconds',error=null,updated_at=now()
    WHERE id=$1 AND status IN ('queued','running') AND (lease_until IS NULL OR lease_until<now()) RETURNING *`,
    [id, token],
  );
  return run ? { run, token } : null;
}
export async function assertActive(id: string, token: string) {
  const result = await pool.query(
    "UPDATE creative_run SET lease_until=now()+interval '90 seconds' WHERE id=$1 AND worker_token=$2 AND status='running' AND lease_until>now() RETURNING id",
    [id, token],
  );
  if (!result.rowCount)
    throw new Error("This run was stopped or claimed by another worker.");
}
export async function saveCheckpoint(
  id: string,
  token: string,
  state: HarnessState,
) {
  const result = await pool.query(
    "UPDATE creative_run SET checkpoint=$3,lease_until=now()+interval '90 seconds',updated_at=now() WHERE id=$1 AND worker_token=$2 AND status='running' AND lease_until>now() RETURNING id",
    [id, token, JSON.stringify(state)],
  );
  if (!result.rowCount)
    throw new Error("This run no longer owns its execution lease.");
}
export async function finishRun(
  id: string,
  token: string,
  status: "awaiting_review" | "failed",
  error: string | null = null,
) {
  await pool.query(
    `WITH changed AS (
    UPDATE creative_run SET status=$3,error=$4,worker_token=null,lease_until=null,updated_at=now()
    WHERE id=$1 AND worker_token=$2 AND status='running' RETURNING project_id
  ) UPDATE studio_project SET workflow_enabled=false WHERE id IN (SELECT project_id FROM changed)`,
    [id, token, status, error],
  );
}
export async function controlRun(
  projectId: string,
  userId: string,
  id: string,
  action: "stop" | "resume",
) {
  const {
    rows: [run],
  } = await pool.query<HarnessRun>(
    `WITH changed AS (
    UPDATE creative_run SET status=$4,worker_token=null,lease_until=null,error=null,updated_at=now(),
    checkpoint=CASE WHEN $6 THEN
      jsonb_set(CASE WHEN status='awaiting_review' THEN
        jsonb_set(checkpoint - 'proposals', '{creativeDraft}', checkpoint->'proposals')
        ELSE checkpoint END,'{round}','0'::jsonb) ELSE checkpoint END
    WHERE id=$1 AND project_id=$2 AND user_id=$3 AND (
      status=ANY($5::text[]) OR ($6 AND status='awaiting_review' AND decisions='{}'::jsonb
        AND coalesce(jsonb_array_length(checkpoint->'competitorAds'),0)=0)) RETURNING *
  ), project_update AS (
    UPDATE studio_project SET workflow_enabled=$6 WHERE id IN (SELECT project_id FROM changed)
  ) SELECT * FROM changed`,
    [
      id,
      projectId,
      userId,
      action === "stop" ? "stopped" : "queued",
      action === "stop" ? ["queued", "running"] : ["stopped", "failed"],
      action === "resume",
    ],
  );
  return run ?? null;
}
export async function reviewAngle(
  projectId: string,
  userId: string,
  id: string,
  angleId: string,
  decision: string,
  feedback: string,
) {
  const {
    rows: [run],
  } = await pool.query<HarnessRun>(
    `UPDATE creative_run SET
    decisions=decisions || jsonb_build_object($4::text,jsonb_build_object('decision',$5::text,'feedback',$6::text)),
    status=CASE WHEN (SELECT count(*) FROM jsonb_object_keys(decisions || jsonb_build_object($4::text,'{}'::jsonb))) = jsonb_array_length(checkpoint->'proposals'->'angles') THEN 'completed' ELSE 'awaiting_review' END,
    updated_at=now() WHERE id=$1 AND project_id=$2 AND user_id=$3 AND status IN ('awaiting_review','completed')
    AND coalesce(jsonb_array_length(checkpoint->'competitorAds'),0)>0
    AND EXISTS(SELECT 1 FROM jsonb_array_elements(checkpoint->'proposals'->'angles') angle WHERE angle->>'id'=$4) RETURNING *`,
    [id, projectId, userId, angleId, decision, feedback],
  );
  return run ?? null;
}
export function publicRun(run: HarnessRun | null) {
  const incomplete =
    run?.status === "awaiting_review" && !run.checkpoint.competitorAds?.length;
  const executing =
    run?.status === "running" &&
    run.lease_until &&
    new Date(run.lease_until).getTime() > Date.now();
  const activeAgent = executing
    ? run.checkpoint.pending.some(
        (item) =>
          item.type === "function_call" &&
          item.name === "consult_creative" &&
          !run.checkpoint.results[item.call_id],
      )
      ? "pixel"
      : "sage"
    : null;
  return run
    ? {
        id: run.id,
        status: incomplete ? "failed" : run.status,
        activeAgent,
        executionStartedAt: run.checkpoint.executionStartedAt ?? null,
        objective: run.objective,
        productName: run.context.product.name,
        events: run.checkpoint.events,
        sources: run.checkpoint.sources,
        proposals: incomplete ? null : (run.checkpoint.proposals ?? null),
        competitorAds: run.checkpoint.competitorAds ?? [],
        competitiveAnalysis: run.checkpoint.competitiveAnalysis ?? null,
        adRanking: run.checkpoint.adRanking ?? null,
        adAnalytics: run.checkpoint.adAnalytics ?? null,
        spendEstimate: estimateCompetitorSpend(
          run.checkpoint.competitorAds ?? [],
          run.context.market,
        ),
        competitiveCoverage: run.checkpoint.competitiveCoverage ?? null,
        spentMicro: run.checkpoint.spentMicro,
        budgetMicro: run.budget_micro,
        decisions: run.decisions,
        error: incomplete
          ? "Research incomplete: competitor ads were not collected. Resume to finish competitor research; the earlier product-only draft is saved."
          : run.error,
        createdAt: run.created_at,
        updatedAt: run.updated_at,
      }
    : null;
}
