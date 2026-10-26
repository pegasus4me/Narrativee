import { API_URL } from "../api-config";
import type { CampaignAdCopy, CampaignGoal } from "./studio";

/** One research angle as shown on a shared campaign. */
export interface SharedAngle {
  id: string;
  title: string;
  audience: string;
  hook: string;
  rationale: string;
}

/** Read-only campaign served to anyone holding its share link. */
export interface SharedCampaign {
  title: string;
  goal: CampaignGoal | null;
  brandName: string;
  projects: ReadonlyArray<{
    id: string;
    title: string | null;
    research: { summary: string; angles: SharedAngle[] } | null;
  }>;
  creatives: ReadonlyArray<{
    id: string;
    name: string;
    assetId: string;
    projectId: string;
    width: number;
    height: number;
    adCopy: CampaignAdCopy | null;
  }>;
}

/** Loads a shared campaign; null when the link does not exist or was turned off. */
export async function getSharedCampaign(
  token: string,
  signal?: AbortSignal,
): Promise<SharedCampaign | null> {
  const response = await fetch(
    `${API_URL}/share/${encodeURIComponent(token)}`,
    { cache: "no-store", signal },
  );
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Could not open the campaign");
  return (await response.json()) as SharedCampaign;
}

/** URL of a creative image inside a shared campaign. */
export const sharedImageUrl = (token: string, assetId: string): string =>
  `${API_URL}/share/${encodeURIComponent(token)}/assets/${encodeURIComponent(assetId)}`;
