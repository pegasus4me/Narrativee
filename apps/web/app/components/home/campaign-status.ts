import type { CampaignProgress, LatestRound } from "@/lib/api/studio";

/** The steps every campaign goes through, in order: one click on a test runs research straight into ads. */
export const CAMPAIGN_STAGES = [
  { id: "research", label: "Research" },
  { id: "ads", label: "Ads" },
  { id: "live", label: "Live" },
] as const;

export type CampaignStage = (typeof CAMPAIGN_STAGES)[number]["id"];

/** Where the home lists a campaign: waiting on the brand, the strategist working on it, its ads live, or neither. */
export type CampaignGroup = "needs" | "working" | "live" | "idle";

/** Where a campaign is and what the home says about it. */
export interface CampaignStatus {
  readonly stage: CampaignStage;
  readonly group: CampaignGroup;
  /** Untranslated; read after `count` when it is set, such as "3 ads ready to launch". */
  readonly label: string;
  readonly count: number | null;
  /** True when the campaign waits on the brand, so it is listed first and stands out. */
  readonly needsYou: boolean;
  /** Set once the newest round is judged: the round to start the next one from. */
  readonly nextRoundFrom: string | null;
}

const status = (
  stage: CampaignStage,
  group: CampaignGroup,
  label: string,
  count: number | null = null,
  nextRoundFrom: string | null = null,
): CampaignStatus => ({
  stage,
  group,
  label,
  count,
  needsYou: group === "needs",
  nextRoundFrom,
});

// Ads that sat unlaunched this long cost the brand its testing week.
const LAUNCH_NUDGE_DAYS = 2;

const hasResults = (round: LatestRound | null | undefined) =>
  Boolean(round?.results);

/** Reads a campaign's state from its research, its ads and their Meta verdicts; what needs the brand wins. */
export function campaignStatus(
  progress: CampaignProgress | undefined,
): CampaignStatus {
  if (!progress) return status("research", "needs", "Ready to start");
  const round = progress.latestRound;
  if (round?.results?.isJudged)
    return status("live", "needs", "Results are in", null, round.projectId);
  switch (progress.runStatus) {
    case "queued":
    case "running":
      return status("research", "working", "Researching");
    case "failed":
      return status("research", "needs", "Research failed");
    // Runs from before ads were made automatically still wait for a pick.
    case "awaiting_review":
      return status("ads", "needs", "Pick your angles");
    case "stopped":
      return status("research", "idle", "Research paused");
    case null:
      return status("research", "needs", "Ready to start");
    case "completed":
      break;
  }
  if (progress.adsLive || hasResults(round))
    return status(
      "live",
      "live",
      progress.adsLive === 1 ? "ad live" : "ads live",
      progress.adsLive,
    );
  if (round?.adsFailed)
    return status(
      "ads",
      "needs",
      round.adsFailed === 1 ? "ad could not be made" : "ads could not be made",
      round.adsFailed,
    );
  if (progress.adsMade && (round?.adsWaitingDays ?? 0) >= LAUNCH_NUDGE_DAYS)
    return status(
      "ads",
      "needs",
      "days since the ads were made: launch them on Meta",
      round?.adsWaitingDays,
    );
  if (progress.adsMade)
    return status(
      "ads",
      "needs",
      progress.adsMade === 1 ? "ad ready to launch" : "ads ready to launch",
      progress.adsMade,
    );
  return status("ads", "working", "Making the ads");
}
