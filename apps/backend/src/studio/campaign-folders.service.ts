import type { CampaignContext } from "./campaign-context";
import type { CampaignGoal } from "./campaign-goal";
import type { CampaignProgress } from "./campaign-progress.types";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../auth/auth";
import {
  brand,
  brandProduct,
  studioCampaign,
  studioProject,
} from "../auth/schema/schema";

const campaignProjects = sql`SELECT id FROM studio_project WHERE campaign_id = ${studioCampaign.id}`;

/** One query per column, read alongside the campaign list; a brand has few campaigns. */
const campaignProgress = {
  runStatus: sql<CampaignProgress["runStatus"]>`(
    SELECT status FROM creative_run WHERE project_id IN (${campaignProjects})
    ORDER BY created_at DESC LIMIT 1)`,
  adsMade: sql<number>`(
    SELECT count(*)::int FROM studio_asset
    WHERE source = 'generated' AND project_id IN (${campaignProjects}))`,
  adsLive: sql<number>`(
    SELECT count(DISTINCT link.meta_ad_id)::int FROM creative_ad_link link
    JOIN studio_asset asset ON asset.id = link.asset_id
    WHERE asset.project_id IN (${campaignProjects}))`,
};

export async function listStudioCampaigns(brandId: string, userId: string) {
  const [ownedBrand] = await db
    .select({ id: brand.id })
    .from(brand)
    .where(and(eq(brand.id, brandId), eq(brand.userId, userId)))
    .limit(1);
  if (!ownedBrand) return null;
  return db
    .select({
      id: studioCampaign.id,
      brandId: studioCampaign.brandId,
      title: studioCampaign.title,
      goal: studioCampaign.goal,
      context: studioCampaign.context,
      shareToken: studioCampaign.shareToken,
      createdAt: studioCampaign.createdAt,
      progress: campaignProgress,
    })
    .from(studioCampaign)
    .where(
      and(
        eq(studioCampaign.brandId, brandId),
        eq(studioCampaign.userId, userId),
      ),
    )
    .orderBy(desc(studioCampaign.createdAt), desc(studioCampaign.id));
}

export async function createStudioCampaign(
  brandId: string,
  userId: string,
  title: string,
  goal: CampaignGoal,
  context: CampaignContext = {},
) {
  return db.transaction(async (transaction) => {
    const [ownedBrand] = await transaction
      .select({ id: brand.id })
      .from(brand)
      .where(and(eq(brand.id, brandId), eq(brand.userId, userId)))
      .for("update")
      .limit(1);
    if (!ownedBrand) return null;
    const [campaign] = await transaction
      .insert(studioCampaign)
      .values({ brandId, userId, title, goal, context })
      .returning({
        id: studioCampaign.id,
        brandId: studioCampaign.brandId,
        title: studioCampaign.title,
        goal: studioCampaign.goal,
        context: studioCampaign.context,
        createdAt: studioCampaign.createdAt,
      });
    return campaign ?? null;
  });
}

export async function deleteStudioCampaign(id: string, userId: string) {
  return db.transaction(async (transaction) => {
    const [campaign] = await transaction
      .select({ id: studioCampaign.id })
      .from(studioCampaign)
      .where(and(eq(studioCampaign.id, id), eq(studioCampaign.userId, userId)))
      .for("update")
      .limit(1);
    if (!campaign) return null;

    const projects = await transaction
      .update(studioProject)
      .set({ campaignId: null, updatedAt: new Date() })
      .where(
        and(eq(studioProject.campaignId, id), eq(studioProject.userId, userId)),
      )
      .returning({ id: studioProject.id });
    await transaction
      .delete(studioCampaign)
      .where(and(eq(studioCampaign.id, id), eq(studioCampaign.userId, userId)));
    return { id, unfiledProjectCount: projects.length };
  });
}

export async function setStudioProjectWorkflow(
  id: string,
  userId: string,
  workflowEnabled: boolean,
) {
  const [project] = await db
    .update(studioProject)
    .set({ workflowEnabled, updatedAt: new Date() })
    .where(and(eq(studioProject.id, id), eq(studioProject.userId, userId)))
    .returning({
      id: studioProject.id,
      workflowEnabled: studioProject.workflowEnabled,
    });
  return project ?? null;
}

export async function moveStudioProject(
  id: string,
  userId: string,
  campaignId: string | null,
) {
  return db.transaction(async (transaction) => {
    const [project] = await transaction
      .select({ brandId: studioProject.brandId })
      .from(studioProject)
      .where(and(eq(studioProject.id, id), eq(studioProject.userId, userId)))
      .for("update")
      .limit(1);
    if (!project) return null;
    if (campaignId) {
      const [campaign] = await transaction
        .select({ id: studioCampaign.id })
        .from(studioCampaign)
        .where(
          and(
            eq(studioCampaign.id, campaignId),
            eq(studioCampaign.brandId, project.brandId),
            eq(studioCampaign.userId, userId),
          ),
        )
        .limit(1);
      if (!campaign) return null;
    }
    const [updated] = await transaction
      .update(studioProject)
      .set({ campaignId, updatedAt: new Date() })
      .where(and(eq(studioProject.id, id), eq(studioProject.userId, userId)))
      .returning({
        id: studioProject.id,
        campaignId: studioProject.campaignId,
      });
    return updated ?? null;
  });
}

export async function setStudioProjectProduct(
  id: string,
  userId: string,
  productId: string | null,
) {
  return db.transaction(async (transaction) => {
    const [project] = await transaction
      .select({ brandId: studioProject.brandId })
      .from(studioProject)
      .where(and(eq(studioProject.id, id), eq(studioProject.userId, userId)))
      .for("update")
      .limit(1);
    if (!project) return null;

    if (productId) {
      const [product] = await transaction
        .select({ id: brandProduct.id })
        .from(brandProduct)
        .where(
          and(
            eq(brandProduct.id, productId),
            eq(brandProduct.brandId, project.brandId),
          ),
        )
        .limit(1);
      if (!product) return null;
    }

    const [updated] = await transaction
      .update(studioProject)
      .set({ productId, updatedAt: new Date() })
      .where(and(eq(studioProject.id, id), eq(studioProject.userId, userId)))
      .returning({ id: studioProject.id, productId: studioProject.productId });
    return updated ?? null;
  });
}

export async function setCampaignGoal(
  id: string,
  userId: string,
  goal: CampaignGoal,
  context?: CampaignContext,
  title?: string,
) {
  const [campaign] = await db
    .update(studioCampaign)
    .set({
      goal,
      ...(title === undefined ? {} : { title }),
      ...(context === undefined ? {} : { context }),
    })
    .where(and(eq(studioCampaign.id, id), eq(studioCampaign.userId, userId)))
    .returning({
      id: studioCampaign.id,
      title: studioCampaign.title,
      goal: studioCampaign.goal,
      context: studioCampaign.context,
    });
  return campaign ?? null;
}
