import type { StudioCampaign, StudioChat } from "./api/studio";

const newestFirst = (a: string, b: string): number => b.localeCompare(a);

/**
 * Orders projects by last edit and campaigns by their latest activity
 * (their own creation or the last edit of any of their projects), newest first.
 */
export function sortByRecentActivity(
  campaigns: readonly StudioCampaign[],
  projects: readonly StudioChat[],
): { campaigns: StudioCampaign[]; projects: StudioChat[] } {
  const sortedProjects = [...projects].sort((a, b) =>
    newestFirst(a.updatedAt, b.updatedAt),
  );
  const lastActivity = new Map<string, string>();
  for (const campaign of campaigns)
    lastActivity.set(campaign.id, campaign.createdAt);
  for (const project of sortedProjects) {
    const current = project.campaignId && lastActivity.get(project.campaignId);
    if (current && project.updatedAt > current)
      lastActivity.set(project.campaignId!, project.updatedAt);
  }
  const sortedCampaigns = [...campaigns].sort((a, b) =>
    newestFirst(lastActivity.get(a.id)!, lastActivity.get(b.id)!),
  );
  return { campaigns: sortedCampaigns, projects: sortedProjects };
}
