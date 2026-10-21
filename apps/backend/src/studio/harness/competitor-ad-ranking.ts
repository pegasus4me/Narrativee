import type {
  AdInvestmentSignal,
  CompetitorAd,
  CompetitorAdRanking,
  RankedCompetitorAd,
  ResearchAd,
} from "./harness.schema";

const MS_PER_DAY = 86_400_000;
const CREATIVE_KEY_LENGTH = 200;
const RANKING_METHOD = [
  "Ads with Meta-published EU reach rank first, by reach.",
  "Other ads rank by investment score: days running × live variants of the same creative.",
  "Reach and longevity show where competitors keep budget, not conversions, ROAS or CTR.",
] as const;

/** Whole days an ad has delivered, from its start to its stop date or `now`. */
export function daysRunning(ad: ResearchAd, now: Date): number | null {
  if (!ad.startedAt) return null;
  const start = Date.parse(ad.startedAt);
  if (Number.isNaN(start)) return null;
  const parsedEnd = ad.endedAt ? Date.parse(ad.endedAt) : Number.NaN;
  const end = Number.isNaN(parsedEnd)
    ? now.getTime()
    : Math.min(parsedEnd, now.getTime());
  return Math.max(0, Math.floor((end - start) / MS_PER_DAY));
}

function creativeKey(ad: ResearchAd): string | null {
  const text = ad.text.replace(/\s+/g, " ").trim().toLowerCase();
  return text
    ? `${ad.advertiser.toLowerCase()}|${text.slice(0, CREATIVE_KEY_LENGTH)}`
    : null;
}

/**
 * Counts live ads running the same creative: the provider's grouping when it
 * reports one, otherwise identical copy from the same advertiser in research.
 */
export function countCreativeVariants(
  ad: ResearchAd,
  observedAds: readonly ResearchAd[],
): number {
  const key = creativeKey(ad);
  const ids = new Set(
    key
      ? observedAds
          .filter((candidate) => creativeKey(candidate) === key)
          .map(({ id }) => id)
      : [],
  );
  ids.add(ad.id);
  return Math.max(ids.size, ad.variantCount ?? 1);
}

function investmentSignal(ad: CompetitorAd): AdInvestmentSignal {
  return typeof ad.euReach === "number" && ad.euReach > 0
    ? { basis: "eu_reach", euReach: ad.euReach }
    : { basis: "delivery" };
}

function compareRankedAds(a: RankedCompetitorAd, b: RankedCompetitorAd) {
  const reachA = a.signal.basis === "eu_reach" ? a.signal.euReach : -1;
  const reachB = b.signal.basis === "eu_reach" ? b.signal.euReach : -1;
  if (reachA !== reachB) return reachB - reachA;
  return b.investmentScore - a.investmentScore;
}

/**
 * Ranks selected competitor ads by observed investment so the creative step
 * learns most from the creatives competitors keep funding.
 */
export function rankCompetitorAds(
  ads: readonly CompetitorAd[],
  observedAds: readonly ResearchAd[],
  now: Date,
): CompetitorAdRanking {
  const ranked = ads
    .map((ad): RankedCompetitorAd => {
      const days = daysRunning(ad, now);
      const variantCount = countCreativeVariants(ad, observedAds);
      return {
        rank: 0,
        adId: ad.id,
        advertiser: ad.advertiser,
        sourceUrl: ad.sourceUrl,
        daysRunning: days,
        variantCount,
        investmentScore: (days ?? 0) * variantCount,
        signal: investmentSignal(ad),
      };
    })
    .sort(compareRankedAds)
    .map((ad, index) => ({ ...ad, rank: index + 1 }));
  return { ads: ranked, method: RANKING_METHOD };
}
