import type { AdReference } from "../ad-references/ad-references.types";
import type { NameAngles } from "./ad-check.angles";
import { rankAds } from "./ad-check.ranking";
import type { CompetitorReport, FoundCompetitor } from "./ad-check.types";

const CACHE_MS = 12 * 60 * 60 * 1000;
const MAX_CACHED_REPORTS = 200;
// About 30 ads per page and one provider credit each.
const MAX_AD_PAGES = 3;
const MAX_RANKED_ADS = 20;

export interface AdReaderDependencies {
  readonly readAdsPage: (
    pageId: string,
    country: string,
    cursor?: string,
  ) => Promise<{ items: AdReference[]; cursor: string | null }>;
  /** Null when no model is configured; reports then carry no angles. */
  readonly nameAngles: NameAngles | null;
  readonly now?: () => number;
}

export type ReadCompetitorAds = (
  competitor: Pick<FoundCompetitor, "name" | "metaPageId">,
  country: string,
) => Promise<CompetitorReport>;

/**
 * Builds the reader for one competitor: read its page's active ads, rank them by days
 * live and name the angles. Each page and country is cached for 12 hours so repeated
 * checks cost no provider credits; a failed read is not cached.
 */
export function createAdReader(deps: AdReaderDependencies): ReadCompetitorAds {
  const now = deps.now ?? Date.now;
  const cache = new Map<
    string,
    { expires: number; report: Promise<CompetitorReport> }
  >();

  async function readAds(
    pageId: string,
    country: string,
  ): Promise<{ ads: AdReference[]; isPartial: boolean }> {
    const ads = new Map<string, AdReference>();
    let cursor: string | undefined;
    for (let page = 0; page < MAX_AD_PAGES; page++) {
      const result = await deps.readAdsPage(pageId, country, cursor);
      for (const ad of result.items) ads.set(ad.id, ad);
      if (!result.cursor || result.items.length === 0)
        return { ads: [...ads.values()], isPartial: false };
      cursor = result.cursor;
    }
    // shortcut: stops after MAX_AD_PAGES, so a page with more ads is ranked on a partial read; raise it if large advertisers matter.
    return { ads: [...ads.values()], isPartial: true };
  }

  async function build(
    { name, metaPageId }: Pick<FoundCompetitor, "name" | "metaPageId">,
    country: string,
  ): Promise<CompetitorReport> {
    const pageUrl = `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=${country}&view_all_page_id=${metaPageId}`;
    const { ads, isPartial } = await readAds(metaPageId, country);
    const ranked = rankAds(ads, now()).slice(0, MAX_RANKED_ADS);
    if (ranked.length === 0) return { status: "no_ads", name, pageUrl };
    // An unnamed angle is shown as missing; the ranking itself never depends on the model.
    const angles = deps.nameAngles
      ? await deps.nameAngles(ranked).catch((cause: unknown) => {
          console.error("Ad check angle naming failed", cause);
          return new Map<string, string>();
        })
      : new Map<string, string>();
    return {
      status: "found",
      name,
      pageUrl,
      adsRead: ads.length,
      isPartial,
      ads: ranked.map((ad) => ({ ...ad, angle: angles.get(ad.id) ?? null })),
    };
  }

  return (competitor, country) => {
    const key = `${country}:${competitor.metaPageId}`;
    const cached = cache.get(key);
    if (cached && cached.expires > now()) return cached.report;
    const report = build(competitor, country);
    if (cache.size >= MAX_CACHED_REPORTS)
      cache.delete(cache.keys().next().value!);
    cache.set(key, { expires: now() + CACHE_MS, report });
    report.catch(() => cache.delete(key));
    return report;
  };
}
