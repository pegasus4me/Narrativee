/** The newest round's live state: what the strategist is doing, what failed and how its ads did. */
export interface LatestRound {
  /** The round's creative, to start the next round from it. */
  readonly projectId: string;
  /** The strategist's newest step while research runs; null otherwise. */
  readonly activity: string | null;
  /** Whole days since the round's last ad was made while none is live; null once an ad spends or before any is made. */
  readonly adsWaitingDays: number | null;
  /** Ads of the round that could not be made. */
  readonly adsFailed: number;
  /** Verdicts once its ads recorded their creatives; null before. */
  readonly results: {
    readonly won: number;
    readonly lost: number;
    /** Live ads still under the spend to judge. */
    readonly spending: number;
    /** Every live ad judged: the next round can start. */
    readonly isJudged: boolean;
  } | null;
}

/** Where a campaign stands, from its research runs, the ads made in it and those linked to live Meta ads. */
export interface CampaignProgress {
  /** The newest research run's status, or null before any research. */
  readonly runStatus:
    | "queued"
    | "running"
    | "awaiting_review"
    | "completed"
    | "stopped"
    | "failed"
    | null;
  readonly adsMade: number;
  readonly adsLive: number;
  /** Set by the campaign list route only; null before the first round has research. */
  readonly latestRound?: LatestRound | null;
}
