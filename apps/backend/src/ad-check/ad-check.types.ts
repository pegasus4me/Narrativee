/** One distinct ad of a competitor, ranked by how long it has been running. */
export interface RankedAd {
  readonly id: string;
  /** Public Ad Library permalink; an ad without one is never returned. */
  readonly sourceUrl: string;
  readonly text: string;
  readonly startedAt: string;
  /** Whole days since Meta's start date, computed by the server. */
  readonly daysLive: number;
  /** Active ads sharing this ad's text, this one included. */
  readonly versions: number;
  /** One-line angle named by the model, or null when it could not be named. */
  readonly angle: string | null;
}

/** A competitor found for the visitor's brand, with its Facebook page. */
export interface FoundCompetitor {
  readonly name: string;
  readonly domain: string | null;
  readonly metaPageId: string;
  readonly type: "direct" | "substitute";
}

/** What the check found for one competitor's page. */
export type CompetitorReport =
  | {
      readonly status: "no_ads";
      readonly name: string;
      readonly pageUrl: string;
    }
  | {
      readonly status: "found";
      readonly name: string;
      readonly pageUrl: string;
      /** Active ads read from Meta for this page. */
      readonly adsRead: number;
      /** True when the page has more active ads than the check reads. */
      readonly isPartial: boolean;
      readonly ads: readonly RankedAd[];
    };

export type AdCheckStep =
  | "reading_site"
  | "finding_competitors"
  | "reading_ads"
  | "done"
  | "failed";

/**
 * What a visitor may see of a check. Names and totals are public; the ranked ads need an account.
 * `reports` is null while locked or unfinished.
 */
export interface AdCheckView {
  readonly id: string;
  readonly step: AdCheckStep;
  readonly error: string | null;
  readonly competitors: readonly { readonly name: string }[];
  readonly totals: { readonly competitors: number; readonly ads: number } | null;
  readonly reports: readonly CompetitorReport[] | null;
}
