import type { BrandProduct } from "@/lib/api/brand-brain";
import {
  campaignGoals,
  type StudioCampaign,
  type StudioChat,
} from "@/lib/api/studio";
import { sortByRecentActivity } from "@/lib/sort-by-recent-activity";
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

/** Turns campaigns, their creative files and the brand's products into Home lines, most recently active first. */
export function buildHomeCampaignRows(
  campaigns: readonly StudioCampaign[],
  projects: readonly StudioChat[],
  products: readonly Pick<BrandProduct, "id" | "name">[],
): HomeCampaignRow[] {
  const nameById = new Map(
    products.map((product) => [product.id, product.name]),
  );
  const sorted = sortByRecentActivity(campaigns, projects);
  return sorted.campaigns.map((campaign) => ({
    id: campaign.id,
    title: campaign.title,
    goalLabel:
      campaignGoals.find((goal) => goal.id === campaign.goal)?.label ?? null,
    markets: campaign.context.markets ?? [],
    productNames: productNamesOf(
      sorted.projects.filter((project) => project.campaignId === campaign.id),
      nameById,
    ),
  }));
}
