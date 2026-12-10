/** What a brand's market is searched as, chosen once from its Brand Brain. */
export interface TrendTerms {
  /** 1-2 short generic searches for the category, never the brand's own name, such as "fresh dog food". */
  readonly terms: readonly string[];
  /** Two-letter country code of the brand's main market, such as "US". */
  readonly geo: string;
}

/** A search Google Trends reports as rising around one of the brand's terms. */
export interface RisingQuery {
  readonly term: string;
  readonly query: string;
  /** Percent growth over the window; for a breakout, the provider's raw score. */
  readonly growth: number;
  /** Google's "Breakout": growth above 5000%, too new to measure. */
  readonly isBreakout: boolean;
  readonly geo: string;
  readonly url: string;
}

/** The model's reading of one rising search, for the brand that sells into it. */
export interface TrendAnalysis {
  /** False for searches about other categories, celebrities, news or unrelated breeds and products. */
  readonly relevant: boolean;
  /** One short sentence on what the search says buyers want or worry about. */
  readonly why: string;
}

/** Where rising searches come from; injected so tests need no network. */
export interface TrendsReader {
  risingQueries(term: string, geo: string): Promise<RisingQuery[]>;
}

/** What one market-trends pass did, for the task's log. */
export interface TrendsResult {
  readonly read: number;
  readonly added: number;
  readonly analyzed: number;
  readonly failed: number;
}
