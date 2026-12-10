import type { WatchedBrand } from "./market-trends.store";
import type {
  RisingQuery,
  TrendAnalysis,
  TrendTerms,
  TrendsReader,
  TrendsResult,
} from "./market-trends.types";
import { QUERIES_PER_REQUEST } from "./trend-analysis";

/** Searches labelled per pass; a pass rarely finds more, and leftovers wait for the next one. */
const MAX_ANALYZED_PER_PASS = 80;

/** Everything one pass touches outside itself; the store and model in production, fakes in tests. */
export interface TrendsDependencies {
  readonly reader: TrendsReader;
  chooseTerms(): Promise<TrendTerms>;
  saveTerms(terms: TrendTerms): Promise<void>;
  saveQueries(queries: readonly RisingQuery[]): Promise<number>;
  pending(
    limit: number,
  ): Promise<{ id: string; term: string; query: string }[]>;
  saveAnalysis(id: string, analysis: TrendAnalysis): Promise<void>;
  analyze(
    queries: readonly Pick<RisingQuery, "term" | "query">[],
  ): Promise<(TrendAnalysis | null)[]>;
}

/** The brand's saved terms, or ones the model chooses now and saves. */
async function termsFor(
  brand: WatchedBrand,
  deps: TrendsDependencies,
): Promise<TrendTerms> {
  if (brand.terms) return brand.terms;
  const terms = await deps.chooseTerms();
  await deps.saveTerms(terms);
  return terms;
}

/** Reads rising searches for every term; one failing term is counted, never thrown. Searches seen under two terms are kept once. */
export async function readRisingQueries(
  terms: TrendTerms,
  reader: TrendsReader,
): Promise<{ queries: RisingQuery[]; failed: number }> {
  const results = await Promise.allSettled(
    terms.terms.map((term) => reader.risingQueries(term, terms.geo)),
  );
  const queries = new Map<string, RisingQuery>();
  let failed = 0;
  for (const result of results) {
    if (result.status === "rejected") {
      failed++;
      console.error("Market trends term failed", result.reason);
      continue;
    }
    for (const query of result.value)
      if (!queries.has(query.query)) queries.set(query.query, query);
  }
  return { queries: [...queries.values()], failed };
}

async function analyzePending(deps: TrendsDependencies): Promise<number> {
  const pending = await deps.pending(MAX_ANALYZED_PER_PASS);
  let analyzed = 0;
  for (let start = 0; start < pending.length; start += QUERIES_PER_REQUEST) {
    const batch = pending.slice(start, start + QUERIES_PER_REQUEST);
    const results = await deps.analyze(batch);
    for (const [index, analysis] of results.entries()) {
      const row = batch[index];
      if (!row || !analysis) continue;
      await deps.saveAnalysis(row.id, analysis);
      analyzed++;
    }
  }
  return analyzed;
}

/** One market-trends pass: choose the brand's terms once, store new rising searches, label what waits. */
export async function watchMarket(
  brand: WatchedBrand,
  deps: TrendsDependencies,
): Promise<TrendsResult> {
  const terms = await termsFor(brand, deps);
  const { queries, failed } = await readRisingQueries(terms, deps.reader);
  const added = await deps.saveQueries(queries);
  const analyzed = await analyzePending(deps);
  return { read: queries.length, added, analyzed, failed };
}
