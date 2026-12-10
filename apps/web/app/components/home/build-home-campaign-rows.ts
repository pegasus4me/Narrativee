import type { BrandProduct } from "@/lib/api/brand-brain";
import type { StudioCampaign, StudioChat } from "@/lib/api/studio";
import { sortByRecentActivity } from "@/lib/sort-by-recent-activity";
import { campaignStatus } from "./campaign-status";
import type { HomeCampaignRow } from "./home-campaigns.types";

function productNamesOf(
  projects: readonly StudioChat[],
  nameById: ReadonlyMap<string, string>,
): string[] {
  const names = projects.flatMap((project) => {
    const name = project.productId ? nameById.get(project.productId) : null;
    return name ? [name] : [];
  });
  return [...new Set(names)];
}

/** Turns campaigns, their creative files and the brand's products into Home lines: those waiting on the brand first, then most recently active. */
export function buildHomeCampaignRows(
  campaigns: readonly StudioCampaign[],
  projects: readonly StudioChat[],
  products: readonly Pick<BrandProduct, "id" | "name">[],
): HomeCampaignRow[] {
  const nameById = new Map(
    products.map((product) => [product.id, product.name]),
  );
  const sorted = sortByRecentActivity(campaigns, projects);
  const rows = sorted.campaigns.map((campaign) => ({
    id: campaign.id,
    title: campaign.title,
    createdAt: campaign.createdAt,
    productNames: productNamesOf(
      sorted.projects.filter((project) => project.campaignId === campaign.id),
      nameById,
    ),
    status: campaignStatus(campaign.progress),
    latestRound: campaign.progress?.latestRound ?? null,
  }));
  return rows.sort(
    (a, b) => Number(b.status.needsYou) - Number(a.status.needsYou),
  );
}
