import { and, desc, eq, isNotNull } from "drizzle-orm";
import { db } from "../auth/auth";
import {
  brand,
  brandProduct,
  strategistProposal,
  strategistReview,
} from "../auth/schema/schema";
import { loadBrandBrainContext } from "../Brand/brand-brain/context";
import { loadBrandVoice, loadResearchTimeline } from "../Brand/brand-listening";
import { latestRoundVerdicts } from "../studio/harness/angle-results.service";
import { listStudioCampaigns } from "../studio/campaign-folders.service";
import type { ReviewMaterials } from "./strategist-review";
import type {
  ReviewOutcome,
  StrategistProposal,
  StrategistState,
} from "./strategist.types";

/** Voice themes the strategist reads; the biggest ones carry the signal. */
const VOICE_THEMES = 8;

/** Everything a review reads, or null when the brand no longer belongs to this owner. */
export async function loadReviewMaterials(
  brandId: string,
  userId: string,
): Promise<ReviewMaterials | null> {
  const [owned] = await db
    .select({ name: brand.name })
    .from(brand)
    .where(and(eq(brand.id, brandId), eq(brand.userId, userId)));
  if (!owned) return null;
  const [brain, voice, findings, campaigns, open, last] = await Promise.all([
    loadBrandBrainContext(brandId),
    loadBrandVoice(brandId),
    loadResearchTimeline(brandId),
    listStudioCampaigns(brandId, userId),
    db
      .select({
        title: strategistProposal.title,
        angle: strategistProposal.angle,
      })
      .from(strategistProposal)
      .where(
        and(
          eq(strategistProposal.brandId, brandId),
          eq(strategistProposal.status, "open"),
        ),
      ),
    latestReview(brandId),
  ]);
  return {
    brandName: owned.name,
    customers: brain.businessContext?.customerProfile ?? null,
    products: (brain.products ?? []).map(({ id, name, description }) => ({
      id,
      name,
      description,
    })),
    voice: { ...voice, themes: voice.themes.slice(0, VOICE_THEMES) },
    findings,
    campaigns: await Promise.all(
      (campaigns ?? []).map(async ({ id, title, progress }) => ({
        title,
        progress,
        // A round whose results cannot be read is a round without verdicts, never a failed review.
        latestRound: await latestRoundVerdicts(id).catch(() => null),
      })),
    ),
    openProposals: open,
    strategy: last?.strategy ?? null,
    lastReviewAt: last?.createdAt ?? null,
  };
}

async function latestReview(brandId: string) {
  const [row] = await db
    .select()
    .from(strategistReview)
    .where(eq(strategistReview.brandId, brandId))
    .orderBy(desc(strategistReview.createdAt))
    .limit(1);
  return row ?? null;
}

/** Saves a review and its proposals together, so a proposal never points at a missing review. */
export async function saveReview(
  brandId: string,
  outcome: ReviewOutcome,
): Promise<void> {
  await db.transaction(async (transaction) => {
    const [review] = await transaction
      .insert(strategistReview)
      .values({ brandId, note: outcome.note, strategy: outcome.strategy })
      .returning({ id: strategistReview.id });
    if (!outcome.proposals.length) return;
    await transaction.insert(strategistProposal).values(
      outcome.proposals.map((proposal) => ({
        brandId,
        reviewId: review!.id,
        productId: proposal.productId,
        title: proposal.title,
        angle: proposal.angle,
        whyNow: proposal.whyNow,
        hypothesis: proposal.hypothesis,
        winSignal: proposal.winSignal,
        evidence: [...proposal.evidence],
      })),
    );
  });
}

/** The columns a proposal is read with, joined with its product's name. */
export const proposalColumns = {
  id: strategistProposal.id,
  title: strategistProposal.title,
  productId: strategistProposal.productId,
  productName: brandProduct.name,
  angle: strategistProposal.angle,
  whyNow: strategistProposal.whyNow,
  hypothesis: strategistProposal.hypothesis,
  winSignal: strategistProposal.winSignal,
  evidence: strategistProposal.evidence,
  campaign: strategistProposal.campaign,
  status: strategistProposal.status,
  campaignId: strategistProposal.campaignId,
  createdAt: strategistProposal.createdAt,
};

/** The latest review and the daily proposals waiting on the brand, newest first. */
export async function loadStrategistState(
  brandId: string,
): Promise<StrategistState> {
  const [review, proposals] = await Promise.all([
    latestReview(brandId),
    db
      .select(proposalColumns)
      .from(strategistProposal)
      .leftJoin(brandProduct, eq(brandProduct.id, strategistProposal.productId))
      // Tests proposed in the conversation show there, under the message that proposed them.
      .where(
        and(
          eq(strategistProposal.brandId, brandId),
          eq(strategistProposal.status, "open"),
          isNotNull(strategistProposal.reviewId),
        ),
      )
      .orderBy(desc(strategistProposal.createdAt)),
  ]);
  return {
    review: review
      ? {
          note: review.note,
          strategy: review.strategy,
          at: review.createdAt.toISOString(),
        }
      : null,
    proposals: proposals.map(toProposal),
  };
}

/** A proposal row as the API returns it. */
export function toProposal(
  row: Omit<StrategistProposal, "createdAt"> & { createdAt: Date },
): StrategistProposal {
  return { ...row, createdAt: row.createdAt.toISOString() };
}

/** The test a campaign of this brand was started from, or null for a campaign made by hand. */
export async function proposalForCampaign(
  brandId: string,
  campaignId: string,
): Promise<StrategistProposal | null> {
  const [row] = await db
    .select(proposalColumns)
    .from(strategistProposal)
    .leftJoin(brandProduct, eq(brandProduct.id, strategistProposal.productId))
    .where(
      and(
        eq(strategistProposal.brandId, brandId),
        eq(strategistProposal.campaignId, campaignId),
      ),
    )
    .orderBy(desc(strategistProposal.createdAt))
    .limit(1);
  return row ? toProposal(row) : null;
}

/** An open proposal of this brand, or null when it was already decided or belongs elsewhere. */
export async function openProposal(
  brandId: string,
  proposalId: string,
): Promise<StrategistProposal | null> {
  const [row] = await db
    .select(proposalColumns)
    .from(strategistProposal)
    .leftJoin(brandProduct, eq(brandProduct.id, strategistProposal.productId))
    .where(
      and(
        eq(strategistProposal.id, proposalId),
        eq(strategistProposal.brandId, brandId),
        eq(strategistProposal.status, "open"),
      ),
    );
  return row ? toProposal(row) : null;
}

/** Closes an open proposal; false when another click already decided it. */
export async function decideProposal(
  brandId: string,
  proposalId: string,
  decision: { status: "started"; campaignId: string } | { status: "dismissed" },
): Promise<boolean> {
  const updated = await db
    .update(strategistProposal)
    .set({
      status: decision.status,
      campaignId: decision.status === "started" ? decision.campaignId : null,
      decidedAt: new Date(),
    })
    .where(
      and(
        eq(strategistProposal.id, proposalId),
        eq(strategistProposal.brandId, brandId),
        eq(strategistProposal.status, "open"),
      ),
    )
    .returning({ id: strategistProposal.id });
  return updated.length > 0;
}
