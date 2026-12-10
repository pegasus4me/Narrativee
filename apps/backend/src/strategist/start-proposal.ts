import { MAX_STEERING_CHARS } from "../studio/harness/harness.schema";
import {
  createStudioCampaign,
  deleteStudioCampaign,
  setStudioProjectProduct,
} from "../studio/campaign-folders.service";
import { createStudioProject } from "../studio/studio.service";
import { decideProposal, openProposal } from "./strategist.store";
import type { StartedProposal, StrategistProposal } from "./strategist.types";

/** Campaign titles are capped by the database. */
const MAX_TITLE_CHARS = 100;
// shortcut: a daily proposal has no setup, so it starts as a "sales" campaign named after itself; let the review set one up once it can.
const DEFAULT_GOAL = "sales";

/** The research brief a started test sends: the angle, why now and what a win looks like, within the steering limit. */
export function proposalBrief(proposal: Pick<StrategistProposal, "title" | "angle" | "whyNow" | "hypothesis" | "winSignal">): string {
  return [
    `Test: ${proposal.title}.`,
    `Angle: ${proposal.angle}`,
    `Why now: ${proposal.whyNow}`,
    `Hypothesis: ${proposal.hypothesis}`,
    `A win: ${proposal.winSignal}`,
  ]
    .join("\n")
    .slice(0, MAX_STEERING_CHARS);
}

/** Turns an open proposal into a campaign with one creative for its product; null when it is gone or already decided. */
export async function startProposal(
  brandId: string,
  userId: string,
  proposalId: string,
): Promise<StartedProposal | null> {
  const proposal = await openProposal(brandId, proposalId);
  if (!proposal) return null;
  const title = (proposal.campaign?.name ?? proposal.title).slice(0, MAX_TITLE_CHARS);
  const campaign = await createStudioCampaign(
    brandId,
    userId,
    title,
    proposal.campaign?.goal ?? DEFAULT_GOAL,
    proposal.campaign?.context,
  );
  if (!campaign) return null;
  // A second click that lost the race leaves no empty campaign behind.
  if (!(await decideProposal(brandId, proposalId, { status: "started", campaignId: campaign.id }))) {
    await deleteStudioCampaign(campaign.id, userId);
    return null;
  }
  // The creative is the test itself; the campaign carries the name the team chose.
  const project = await createStudioProject(brandId, userId, campaign.id, proposal.title.slice(0, MAX_TITLE_CHARS));
  if (!project) return null;
  if (proposal.productId) await setStudioProjectProduct(project.id, userId, proposal.productId);
  return { campaignId: campaign.id, projectId: project.id, brief: proposalBrief(proposal) };
}
