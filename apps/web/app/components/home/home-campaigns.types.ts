/** One line of the Home campaign list. */
export interface HomeCampaignRow {
  readonly id: string;
  readonly title: string;
  /** The goal's plain label, or null while the campaign has none. */
  readonly goalLabel: string | null;
  /** ISO 3166 alpha-2 codes of the target markets. */
  readonly markets: readonly string[];
  /** Names of the Brand Brain products the campaign's creative files use. */
  readonly productNames: readonly string[];
}

/** One day of a campaign's Meta results. */
export interface TrendPoint {
  readonly date: string;
  readonly spend: number;
  readonly revenue: number;
}
