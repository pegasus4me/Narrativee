import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "../auth/auth";
import { brand, marketTrend } from "../auth/schema/schema";
import type {
  RisingQuery,
  TrendAnalysis,
  TrendTerms,
} from "./market-trends.types";

/** What market trends need to know about a brand. */
export interface WatchedBrand {
  readonly id: string;
  readonly name: string;
  /** Null until the model has chosen them. */
  readonly terms: TrendTerms | null;
}

/** A stored rising search the model kept, as the timeline and the strategist read it. */
export interface ListedTrend {
  readonly id: string;
  readonly term: string;
  readonly query: string;
  readonly growth: number;
  readonly isBreakout: boolean;
  readonly geo: string;
  readonly url: string;
  readonly why: string;
  readonly firstSeenAt: Date;
}

/** The brand as market trends read it, or null when it no longer exists. */
export async function loadWatchedBrand(
  brandId: string,
): Promise<WatchedBrand | null> {
  const [row] = await db
    .select({ id: brand.id, name: brand.name, terms: brand.trendTerms })
    .from(brand)
    .where(eq(brand.id, brandId));
  return row ?? null;
}

/** Saves the chosen terms, even when empty, so the model is not asked again each pass. */
export async function saveTrendTerms(
  brandId: string,
  terms: TrendTerms,
): Promise<void> {
  await db
    .update(brand)
    .set({ trendTerms: terms })
    .where(eq(brand.id, brandId));
}

/** Stores searches not seen before for this brand and returns how many were new. */
export async function saveRisingQueries(
  brandId: string,
  queries: readonly RisingQuery[],
): Promise<number> {
  if (!queries.length) return 0;
  const added = await db
    .insert(marketTrend)
    .values(queries.map((query) => ({ brandId, ...query })))
    .onConflictDoNothing()
    .returning({ id: marketTrend.id });
  return added.length;
}

/** Searches the model has not read yet, oldest first. */
export async function pendingTrends(
  brandId: string,
  limit: number,
): Promise<{ id: string; term: string; query: string }[]> {
  return db
    .select({
      id: marketTrend.id,
      term: marketTrend.term,
      query: marketTrend.query,
    })
    .from(marketTrend)
    .where(and(eq(marketTrend.brandId, brandId), isNull(marketTrend.analysis)))
    .orderBy(marketTrend.firstSeenAt)
    .limit(limit);
}

export async function saveTrendAnalysis(
  id: string,
  analysis: TrendAnalysis,
): Promise<void> {
  await db.update(marketTrend).set({ analysis }).where(eq(marketTrend.id, id));
}

/** The brand's newest rising searches the model kept, newest first. */
export async function listMarketTrends(
  brandId: string,
  limit: number,
): Promise<ListedTrend[]> {
  const rows = await db
    .select({
      id: marketTrend.id,
      term: marketTrend.term,
      query: marketTrend.query,
      growth: marketTrend.growth,
      isBreakout: marketTrend.isBreakout,
      geo: marketTrend.geo,
      url: marketTrend.url,
      analysis: marketTrend.analysis,
      firstSeenAt: marketTrend.firstSeenAt,
    })
    .from(marketTrend)
    .where(
      and(
        eq(marketTrend.brandId, brandId),
        sql`(${marketTrend.analysis} ->> 'relevant')::boolean`,
      ),
    )
    .orderBy(desc(marketTrend.firstSeenAt), desc(marketTrend.growth))
    .limit(limit);
  return rows.flatMap(({ analysis, ...row }) =>
    analysis ? [{ ...row, why: analysis.why }] : [],
  );
}

/** Rising searches the creative specialist reads; enough to spot a theme, small enough for its input. */
const TRENDS_FOR_ANGLES = 15;

/** A rising search in the short form a research run's creative brief carries. */
export interface MarketTrendBrief {
  readonly search: string;
  readonly category: string;
  /** "+150%" or "Breakout", as Google Trends reports it over the past month. */
  readonly growth: string;
  readonly why: string;
}

/** The brand's newest kept rising searches, for the creative specialist. */
export async function loadMarketTrends(
  brandId: string,
): Promise<MarketTrendBrief[]> {
  return (await listMarketTrends(brandId, TRENDS_FOR_ANGLES)).map(
    ({ query, term, growth, isBreakout, why }) => ({
      search: query,
      category: term,
      growth: isBreakout ? "Breakout" : `+${growth}%`,
      why,
    }),
  );
}
