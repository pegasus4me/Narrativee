import { campaignContextObjective } from "../campaign-context";
import { campaignGoalObjective } from "../campaign-goal";
import { tasks } from "@trigger.dev/sdk";
import { loadBrandBrainContext } from "../../Brand/brand-brain/context";
import { listCompetitors } from "../../competitors";
import { findStudioProject } from "../studio.service";
import {
  readAgentSettings,
  defaultAgentModel,
} from "../agent-settings.service";
import { createRun, type HarnessRun } from "./harness.store";
import type { SavedCompetitor } from "./harness.schema";
import { pool } from "../../auth/auth";
import { assertHarnessDatabase } from "./harness.database";

export function harnessAvailable() {
  try {
    assertHarnessDatabase();
  } catch {
    return false;
  }
  return Boolean(
    process.env.TREG_TOKEN &&
      process.env.TRIGGER_SECRET_KEY &&
      process.env.TRIGGER_PROJECT_REF &&
      process.env.OPENAI_API_KEY,
  );
}
/** The brand's competitors as saved in Brand Brain right now, in the shape a run reads. */
export async function loadSavedCompetitors(
  brandId: string,
): Promise<SavedCompetitor[]> {
  return (await listCompetitors(brandId)).map(
    ({ name, type, domain, metaPageId }) => ({
      name,
      type,
      domain,
      metaPageId,
    }),
  );
}
export async function startHarness(projectId: string, userId: string) {
  const project = await findStudioProject(projectId, userId);
  if (!project) return null;
  if (!project.campaignGoal)
    throw new Error(
      "Choose an objective in the campaign folder before launching research.",
    );
  const objective =
    `${project.campaignTitle}: ${campaignGoalObjective(project.campaignGoal)} ${campaignContextObjective(project.campaignContext ?? {})}`.trim();
  const brain = await loadBrandBrainContext(project.brandId);
  const product = brain.products?.find(({ id }) => id === project.productId);
  if (!product) throw new Error("Select a product before launching research.");
  const competitors = await loadSavedCompetitors(project.brandId);
  // The run reads competitor ads by page ID only; it no longer searches for competitors.
  if (!competitors.some(({ metaPageId }) => metaPageId))
    throw new Error(
      "Add competitors with their Meta page ID in Brand Brain before launching research.",
    );
  const [lead, creative] = await Promise.all([
    readAgentSettings(project.brandId, "brand"),
    readAgentSettings(project.brandId, "creator"),
  ]);
  const { rows: prior } = await pool.query(
    "SELECT checkpoint->'proposals' AS proposals,decisions FROM creative_run WHERE project_id=$1 AND user_id=$2 AND status='completed' ORDER BY created_at DESC LIMIT 2",
    [projectId, userId],
  );
  return createRun(
    projectId,
    userId,
    objective,
    {
      brandId: project.brandId,
      brandName: project.brandName,
      product,
      // The product defines who competes; the brand-level category is often far broader.
      category: `${product.name}: ${product.description}`.slice(0, 500),
      markets: project.campaignContext?.markets,
      platforms: project.campaignContext?.platforms?.filter(
        (platform) => platform !== "tiktok",
      ),
      brandBrain: { ...brain, products: [product] },
      competitors,
      priorResearch: {
        diagnosis: project.analysis?.diagnosis ?? null,
        competitors: project.analysis?.competitorAnalysis ?? null,
        priorDecisions: prior,
      },
      leadModel: lead.model ?? defaultAgentModel(),
      creativeModel: creative.model ?? defaultAgentModel(),
    },
    250_000,
  );
}
export async function enqueueHarness(run: HarnessRun) {
  try {
    await tasks.trigger(
      "creative-harness",
      { runId: run.id },
      {
        idempotencyKey: `creative-harness:${run.id}:${new Date(run.updated_at).toISOString()}`,
      },
    );
  } catch {
    await pool.query(
      `WITH changed AS (
      UPDATE creative_run SET status='failed',error='Research could not be scheduled. Please retry.',updated_at=now()
      WHERE id=$1 AND status='queued' RETURNING project_id
    ) UPDATE studio_project SET workflow_enabled=false WHERE id IN (SELECT project_id FROM changed)`,
      [run.id],
    );
    throw new Error("Research could not be scheduled. Please retry.");
  }
}
