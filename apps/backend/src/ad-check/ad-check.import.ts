import type { AdReference } from "../ad-references/ad-references.types";
import { db } from "../auth/auth";
import { competitorAd } from "../auth/schema/schema";
import { listCompetitors, saveDiscoveredCompetitors } from "../competitors";
import type { AdCheckJob } from "./ad-check.jobs";

export interface ImportResult {
  readonly competitors: number;
  readonly ads: number;
}

/** Rebuilds the stored ad shape from a ranked ad; media files are not kept by the check. */
function toAdReference(
  advertiser: string,
  pageId: string,
  ad: { id: string; sourceUrl: string; text: string; startedAt: string },
): AdReference {
  return {
    id: ad.id,
    advertiser,
    pageId,
    text: ad.text,
    imageUrl: null,
    videoUrl: null,
    sourceUrl: ad.sourceUrl,
    active: true,
    startedAt: ad.startedAt,
  };
}

/**
 * Saves a finished check's competitors in the brand's Brand Brain and stores the ads it read.
 * A competitor the brand already has is not duplicated, and an ad already stored keeps its first-seen date.
 */
export async function importJobIntoBrand(
  brandId: string,
  job: AdCheckJob,
): Promise<ImportResult> {
  const reports = job.reports ?? [];
  const addedCompetitors = await saveDiscoveredCompetitors(
    brandId,
    job.competitors,
  );
  const saved = await listCompetitors(brandId);
  const rows = job.competitors.flatMap((competitor, index) => {
    const report = reports[index];
    const stored = saved.find(({ metaPageId }) => metaPageId === competitor.metaPageId);
    if (!stored || report?.status !== "found") return [];
    return report.ads.map((ad) => ({
      brandId,
      competitorId: stored.id,
      metaAdId: ad.id,
      ad: toAdReference(competitor.name, competitor.metaPageId, ad),
    }));
  });
  if (rows.length === 0) return { competitors: addedCompetitors, ads: 0 };
  const inserted = await db
    .insert(competitorAd)
    .values(rows)
    .onConflictDoNothing({
      target: [competitorAd.competitorId, competitorAd.metaAdId],
    })
    .returning({ id: competitorAd.id });
  return { competitors: addedCompetitors, ads: inserted.length };
}
