import { randomBytes } from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../auth/auth";
import {
  brand,
  studioAsset,
  studioCampaign,
  studioProject,
} from "../auth/schema/schema";
import { readAsset } from "../Brand/brand-brain/storage";
import { latestRun } from "./harness/harness.store";
import { collectProjectCreatives } from "./studio.service";

const SHARE_TOKEN_BYTES = 24;

/** Shape of every share token: 24 random bytes in base64url. */
export const SHARE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{32}$/;

/** Turns sharing on for an owned campaign, reusing an existing token. Null when not owned. */
export async function enableCampaignShare(
  campaignId: string,
  userId: string,
): Promise<string | null> {
  const token = randomBytes(SHARE_TOKEN_BYTES).toString("base64url");
  const [campaign] = await db
    .update(studioCampaign)
    .set({ shareToken: sql`COALESCE(${studioCampaign.shareToken}, ${token})` })
    .where(
      and(eq(studioCampaign.id, campaignId), eq(studioCampaign.userId, userId)),
    )
    .returning({ shareToken: studioCampaign.shareToken });
  return campaign?.shareToken ?? null;
}

/** Turns sharing off; the old link stops working. False when not owned. */
export async function disableCampaignShare(
  campaignId: string,
  userId: string,
): Promise<boolean> {
  const updated = await db
    .update(studioCampaign)
    .set({ shareToken: null })
    .where(
      and(eq(studioCampaign.id, campaignId), eq(studioCampaign.userId, userId)),
    )
    .returning({ id: studioCampaign.id });
  return updated.length > 0;
}

async function findSharedCampaign(token: string) {
  if (!SHARE_TOKEN_PATTERN.test(token)) return null;
  const [campaign] = await db
    .select({
      id: studioCampaign.id,
      userId: studioCampaign.userId,
      title: studioCampaign.title,
      goal: studioCampaign.goal,
      brandName: brand.name,
    })
    .from(studioCampaign)
    .innerJoin(brand, eq(brand.id, studioCampaign.brandId))
    .where(eq(studioCampaign.shareToken, token))
    .limit(1);
  return campaign ?? null;
}

function sharedProjects(campaignId: string, userId: string) {
  return db
    .select({ id: studioProject.id, title: studioProject.title })
    .from(studioProject)
    .where(
      and(
        eq(studioProject.campaignId, campaignId),
        eq(studioProject.userId, userId),
      ),
    )
    .orderBy(desc(studioProject.updatedAt));
}

async function sharedResearch(projectId: string, userId: string) {
  const proposals = (await latestRun(projectId, userId))?.checkpoint.proposals;
  if (!proposals) return null;
  return {
    summary: proposals.summary,
    angles: proposals.angles.map(
      ({ id, title, audience, hook, rationale }) => ({
        id,
        title,
        audience,
        hook,
        rationale,
      }),
    ),
  };
}

/**
 * Read-only view of a shared campaign: its creatives and research angles.
 * Only the campaign's own projects are read, never the rest of the brand.
 */
export async function readSharedCampaign(token: string) {
  const campaign = await findSharedCampaign(token);
  if (!campaign) return null;
  const projects = await sharedProjects(campaign.id, campaign.userId);
  const creatives = await collectProjectCreatives(projects);
  return {
    title: campaign.title,
    goal: campaign.goal,
    brandName: campaign.brandName,
    projects: await Promise.all(
      projects.map(async (project) => ({
        id: project.id,
        title: project.title,
        research: await sharedResearch(project.id, campaign.userId),
      })),
    ),
    creatives: creatives.map(
      ({ id, name, assetId, projectId, width, height, adCopy }) => ({
        id,
        name,
        assetId,
        projectId,
        width,
        height,
        adCopy,
      }),
    ),
  };
}

/** Image bytes of a creative shown in the shared campaign; uploads and drafts stay private. */
export async function readSharedImage(token: string, assetId: string) {
  const campaign = await findSharedCampaign(token);
  if (!campaign) return null;
  const projects = await sharedProjects(campaign.id, campaign.userId);
  const creative = (await collectProjectCreatives(projects)).find(
    (item) => item.assetId === assetId,
  );
  if (!creative) return null;
  const [asset] = await db
    .select({ objectKey: studioAsset.objectKey, mimeType: studioAsset.mimeType })
    .from(studioAsset)
    .where(
      and(
        eq(studioAsset.id, assetId),
        eq(studioAsset.projectId, creative.projectId),
      ),
    )
    .limit(1);
  if (!asset) return null;
  return { bytes: await readAsset(asset.objectKey), mimeType: asset.mimeType };
}
