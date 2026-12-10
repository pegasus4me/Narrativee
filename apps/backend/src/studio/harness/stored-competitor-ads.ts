import { and, desc, eq, gt, isNotNull } from "drizzle-orm";
import { db } from "../../auth/auth";
import { brandCompetitor, competitorAd } from "../../auth/schema/schema";
import type { AdReference } from "../../ad-references/ad-references.types";
import type { ResearchAd } from "./harness.schema";

/** Monitoring reads every page twice a day; an ad missing from the last few passes has stopped or its image link has expired. */
const SEEN_WITHIN_HOURS = 36;
const HOUR_MS = 3_600_000;

/** Monitoring's stored ads of each competitor, keyed by Meta page ID, newest first. */
export type StoredCompetitorAds = Readonly<
  Record<string, readonly ResearchAd[]>
>;

/** A stored Ad Library ad in the shape research reads; the stored ad carries no landing URL or variant count. */
export function storedToResearchAd(ad: AdReference): ResearchAd {
  return {
    id: ad.id,
    advertiser: ad.advertiser,
    text: ad.text,
    sourceUrl: ad.sourceUrl,
    landingUrl: null,
    format: ad.videoUrl ? "VIDEO" : ad.imageUrl ? "IMAGE" : null,
    media: [ad.imageUrl, ad.videoUrl].filter((url): url is string => !!url),
    active: ad.active,
    startedAt: ad.startedAt ?? null,
    endedAt: ad.endedAt ?? null,
    euReach: ad.euReach ?? null,
    platforms: ad.platforms,
  };
}

/** Groups stored rows by their competitor's Meta page, keeping the order they came in. */
export function groupStoredAds(
  rows: readonly { readonly metaPageId: string; readonly ad: AdReference }[],
): StoredCompetitorAds {
  const byPage: Record<string, ResearchAd[]> = {};
  for (const { metaPageId, ad } of rows)
    (byPage[metaPageId] ??= []).push(storedToResearchAd(ad));
  return byPage;
}

/** The competitor ads monitoring found still running in its last passes, so research does not pay to read the same pages again. */
export async function loadStoredCompetitorAds(
  brandId: string,
  now = new Date(),
): Promise<StoredCompetitorAds> {
  const rows = await db
    .select({ metaPageId: brandCompetitor.metaPageId, ad: competitorAd.ad })
    .from(competitorAd)
    .innerJoin(
      brandCompetitor,
      eq(competitorAd.competitorId, brandCompetitor.id),
    )
    .where(
      and(
        eq(competitorAd.brandId, brandId),
        isNotNull(brandCompetitor.metaPageId),
        gt(
          competitorAd.lastSeenAt,
          new Date(now.getTime() - SEEN_WITHIN_HOURS * HOUR_MS),
        ),
      ),
    )
    .orderBy(desc(competitorAd.firstSeenAt));
  return groupStoredAds(
    rows.flatMap(({ metaPageId, ad }) =>
      metaPageId ? [{ metaPageId, ad }] : [],
    ),
  );
}
