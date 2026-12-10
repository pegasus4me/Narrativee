import { desc, eq, sql } from "drizzle-orm";
import { db } from "../auth/auth";
import { brandCompetitor, competitorAd } from "../auth/schema/schema";
import type { AdReference } from "../ad-references/ad-references.types";
import { listCompetitors, type BrandCompetitor } from "./competitor.store";

/** The most recent finds the workspace lists. */
const MAX_LISTED_ADS = 100;

/** Reads one Meta page's currently active ads. */
export type SearchPageAds = (pageId: string) => Promise<readonly AdReference[]>;

/** An ad read from a competitor's Meta page. */
export interface FoundCompetitorAd {
  readonly competitorId: string;
  readonly ad: AdReference;
}

/** What one spying pass over a brand found. */
export interface SpyingResult {
  readonly read: number;
  readonly added: number;
  readonly failed: number;
}

/**
 * Reads the active ads of every competitor that has a Meta page, one page at a time so
 * each competitor gets its own page of results. A failing page is counted, not thrown,
 * so one bad page ID does not hide the other competitors' launches.
 */
export async function readCompetitorAds(
  competitors: readonly Pick<BrandCompetitor, "id" | "metaPageId">[],
  searchPage: SearchPageAds,
): Promise<{ found: FoundCompetitorAd[]; failed: number }> {
  const found: FoundCompetitorAd[] = [];
  let failed = 0;
  for (const { id, metaPageId } of competitors) {
    if (!metaPageId) continue;
    try {
      for (const ad of await searchPage(metaPageId))
        found.push({ competitorId: id, ad });
    } catch (error) {
      failed++;
      console.error("Competitor ads could not be read", metaPageId, error);
    }
  }
  return { found, failed };
}

/**
 * Stores the brand's competitor ads not seen before and refreshes the ones seen again: Ad Library
 * image links expire within days, and research reuses these ads. Stored ads keep their first-seen date.
 */
export async function spyOnCompetitors(
  brandId: string,
  searchPage: SearchPageAds,
): Promise<SpyingResult> {
  const { found, failed } = await readCompetitorAds(
    await listCompetitors(brandId),
    searchPage,
  );
  if (!found.length) return { read: 0, added: 0, failed };
  const added = await db
    .insert(competitorAd)
    .values(
      found.map(({ competitorId, ad }) => ({
        brandId,
        competitorId,
        metaAdId: ad.id,
        ad,
      })),
    )
    .onConflictDoUpdate({
      target: [competitorAd.competitorId, competitorAd.metaAdId],
      set: { ad: sql`excluded.ad`, lastSeenAt: sql`now()` },
    })
    // xmax is 0 only for a row this statement inserted, not one it updated.
    .returning({ isNew: sql<boolean>`(xmax = 0)` });
  return {
    read: found.length,
    added: added.filter(({ isNew }) => isNew).length,
    failed,
  };
}

/** A stored competitor ad as the workspace shows it. */
export interface CompetitorAdFind {
  readonly id: string;
  readonly competitorId: string;
  readonly competitorName: string;
  readonly ad: AdReference;
  readonly firstSeenAt: Date;
}

/** The brand's most recently discovered competitor ads, newest first. */
export async function listCompetitorAds(
  brandId: string,
): Promise<CompetitorAdFind[]> {
  return db
    .select({
      id: competitorAd.id,
      competitorId: competitorAd.competitorId,
      competitorName: brandCompetitor.name,
      ad: competitorAd.ad,
      firstSeenAt: competitorAd.firstSeenAt,
    })
    .from(competitorAd)
    .innerJoin(brandCompetitor, eq(competitorAd.competitorId, brandCompetitor.id))
    .where(eq(competitorAd.brandId, brandId))
    .orderBy(desc(competitorAd.firstSeenAt), desc(competitorAd.id))
    .limit(MAX_LISTED_ADS);
}
