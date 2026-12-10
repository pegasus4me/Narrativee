import { loadBrandBrainContext } from "../Brand/brand-brain/context";
import { meteredOpenAI } from "../usage/openai";
import { billable } from "../usage/operations";
import { watchMarket } from "./market-trends";
import {
  loadWatchedBrand,
  pendingTrends,
  saveRisingQueries,
  saveTrendAnalysis,
  saveTrendTerms,
} from "./market-trends.store";
import type { TrendsResult } from "./market-trends.types";
import { analyzeRisingQueries } from "./trend-analysis";
import { chooseTrendTerms } from "./trend-terms";
import { tregTrendsReader } from "./treg-trends";

const FAILED_BRAND: TrendsResult = {
  read: 0,
  added: 0,
  analyzed: 0,
  failed: 1,
};

/**
 * One market-trends pass for one brand, billed to its owner's credits under `pass`.
 * Never throws: a failed brand reports `failed: 1` so callers can carry on.
 */
export async function watchMarketForOwner(
  brandId: string,
  userId: string,
  pass: string,
): Promise<TrendsResult> {
  const reader = tregTrendsReader();
  const apiKey = process.env.OPENAI_API_KEY;
  if (!reader || !apiKey) return FAILED_BRAND;
  const model = process.env.OPENAI_MODEL ?? "gpt-5.6-luna";
  const client = meteredOpenAI({ apiKey });
  return billable(
    userId,
    "market_trends",
    async () => {
      const watched = await loadWatchedBrand(brandId);
      if (!watched) return FAILED_BRAND;
      return watchMarket(watched, {
        reader,
        chooseTerms: async () =>
          chooseTrendTerms(
            client,
            model,
            watched.name,
            await loadBrandBrainContext(brandId),
          ),
        saveTerms: (terms) => saveTrendTerms(brandId, terms),
        saveQueries: (queries) => saveRisingQueries(brandId, queries),
        pending: (limit) => pendingTrends(brandId, limit),
        saveAnalysis: saveTrendAnalysis,
        analyze: (queries) =>
          analyzeRisingQueries(client, model, watched.name, queries),
      });
    },
    `market-trends:${brandId}:${pass}`,
  ).catch((error: unknown) => {
    console.error("Market trends failed", brandId, error);
    return FAILED_BRAND;
  });
}
