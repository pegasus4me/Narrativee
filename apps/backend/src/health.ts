import type { Request, Response } from "express";
import { sql } from "drizzle-orm";
import { db } from "./auth/auth";

export async function health(_request: Request, response: Response) {
  const revision = process.env.APP_REVISION ?? null;
  response.set("Cache-Control", "no-store");
  try {
    await db.execute(sql`SELECT brand_product.id, brand_brain_asset.product_id,
      onboarding_profile.user_id, onboarding_profile.workspace_type,
      onboarding_profile.workspace_name, onboarding_profile.agency_size,
      onboarding_profile.completed_at, onboarding_profile.updated_at,
      studio_campaign.id, studio_campaign.title, studio_project.campaign_id
      FROM brand_product LEFT JOIN brand_brain_asset ON false
      LEFT JOIN onboarding_profile ON false
      LEFT JOIN studio_campaign ON false
      LEFT JOIN studio_project ON false LIMIT 0`);
    response.json({ status: "ok", revision });
  } catch (error) {
    console.error(
      "API readiness failed",
      error instanceof Error ? error.message : "Unknown error",
    );
    response.status(503).json({ status: "unavailable", revision });
  }
}
