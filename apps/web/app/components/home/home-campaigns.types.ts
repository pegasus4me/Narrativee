import type { LatestRound } from "@/lib/api/studio";
import type { CampaignStatus } from "./campaign-status";

/** One line of the Home campaign list. */
export interface HomeCampaignRow {
  readonly id: string;
  readonly title: string;
  readonly createdAt: string;
  /** Names of the Brand Brain products the campaign's creative files use. */
  readonly productNames: readonly string[];
  readonly status: CampaignStatus;
  /** The newest round's live step and verdicts; null before its research. */
  readonly latestRound: LatestRound | null;
}

/** One day of a campaign's Meta results. */
export interface TrendPoint {
  readonly date: string;
  readonly spend: number;
  readonly revenue: number;
}
