/** What the Ad Library signals say about one ad concept. */
export type ConceptStatus =
  | "proven"
  | "scaling"
  | "long_runner"
  | "steady"
  | "testing";

/** One message (same copy) however many ads and copies of it run. */
export interface AdConcept {
  readonly leadAdId: string;
  readonly libraryUrl: string;
  readonly text: string;
  readonly status: ConceptStatus;
  /** 0–1 ordering score: delivery, then longevity, scale and relaunches. */
  readonly score: number;
  readonly ads: number;
  /** Copies Meta groups under its ads, summed. */
  readonly copies: number;
  /** Best position in Meta's impression-ordered list, 1 = most impressions. */
  readonly bestRank: number;
  readonly oldestDays: number;
  readonly newestDays: number;
  /** Separate launch waves of the same copy. */
  readonly waves: number;
  readonly formats: readonly string[];
  readonly landingPages: readonly string[];
  readonly cta: string | null;
  /** Paid partnership label or creator markers such as "AD|" or #ad. */
  readonly isCreatorStyle: boolean;
  readonly imageUrl: string | null;
}

/** Account-level patterns that frame the concepts. */
export interface AdAccountSummary {
  readonly analyzedAds: number;
  readonly concepts: number;
  readonly statusCounts: Readonly<Partial<Record<ConceptStatus, number>>>;
  /** Ads launched per week, this week first, for the last 12 weeks. */
  readonly launchesPerWeek: readonly number[];
  readonly ageBuckets: Readonly<Record<string, number>>;
  readonly formatMixAll: Readonly<Record<string, number>>;
  readonly formatMixWinners: Readonly<Record<string, number>>;
  readonly creatorShareAll: number;
  readonly creatorShareWinners: number;
  readonly topLandingPages: readonly { readonly page: string; readonly ads: number }[];
}
