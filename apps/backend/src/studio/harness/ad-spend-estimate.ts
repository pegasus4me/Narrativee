import type {
  AdSpendEstimate,
  CompetitorAd,
  CompetitorSpendDisplay,
  NumericRange,
} from "./harness.schema";

/**
 * Approximate Meta feed CPM benchmarks in EUR per EU market. They are planning
 * assumptions, not observed prices; update them as benchmarks move.
 */
export const META_CPM_EUR: Readonly<Record<string, NumericRange>> = {
  AT: { low: 5, high: 9 },
  BE: { low: 5, high: 9 },
  DE: { low: 5, high: 9 },
  DK: { low: 6, high: 10 },
  ES: { low: 3, high: 6 },
  FI: { low: 5, high: 9 },
  FR: { low: 4, high: 8 },
  IE: { low: 6, high: 10 },
  IT: { low: 3, high: 6 },
  NL: { low: 5, high: 9 },
  PL: { low: 2, high: 4 },
  PT: { low: 2.5, high: 5 },
  SE: { low: 5, high: 9 },
};
const DEFAULT_CPM_EUR: NumericRange = { low: 4, high: 8 };
// Meta reports unique reach; lifetime impressions per reached account usually land in this band.
const IMPRESSIONS_PER_REACHED_ACCOUNT: NumericRange = { low: 1.5, high: 2.5 };
const IMPRESSIONS_PER_CPM_UNIT = 1000;

function estimateAdSpend(
  ad: CompetitorAd & { euReach: number },
  cpm: NumericRange,
): AdSpendEstimate {
  const impressions = {
    low: Math.round(ad.euReach * IMPRESSIONS_PER_REACHED_ACCOUNT.low),
    high: Math.round(ad.euReach * IMPRESSIONS_PER_REACHED_ACCOUNT.high),
  };
  return {
    adId: ad.id,
    advertiser: ad.advertiser,
    euReach: ad.euReach,
    impressions,
    spendEur: {
      low: Math.round((impressions.low / IMPRESSIONS_PER_CPM_UNIT) * cpm.low),
      high: Math.round(
        (impressions.high / IMPRESSIONS_PER_CPM_UNIT) * cpm.high,
      ),
    },
  };
}

function hasEuReach(
  ad: CompetitorAd,
): ad is CompetitorAd & { euReach: number } {
  return typeof ad.euReach === "number" && ad.euReach > 0;
}

function totalByAdvertiser(
  estimates: readonly AdSpendEstimate[],
): CompetitorSpendDisplay["advertisers"] {
  const totals = new Map<
    string,
    { estimatedAdCount: number; spendEur: NumericRange }
  >();
  for (const { advertiser, spendEur } of estimates) {
    const current = totals.get(advertiser);
    totals.set(advertiser, {
      estimatedAdCount: (current?.estimatedAdCount ?? 0) + 1,
      spendEur: {
        low: (current?.spendEur.low ?? 0) + spendEur.low,
        high: (current?.spendEur.high ?? 0) + spendEur.high,
      },
    });
  }
  return [...totals.entries()]
    .map(([advertiser, total]) => ({ advertiser, ...total }))
    .sort((a, b) => b.spendEur.high - a.spendEur.high);
}

/**
 * Order-of-magnitude spend for people reviewing a run: EU reach × frequency ×
 * market CPM. Agents rank on observed signals instead, so this never reaches them.
 * Returns null when no selected ad carries Meta's EU reach (e.g. US or GB).
 */
export function estimateCompetitorSpend(
  ads: readonly CompetitorAd[],
  market: string | undefined,
): CompetitorSpendDisplay | null {
  const withReach = ads.filter(hasEuReach);
  if (!withReach.length) return null;
  const cpmMarket = market && META_CPM_EUR[market] ? market : "EU average";
  const cpmEur = META_CPM_EUR[cpmMarket] ?? DEFAULT_CPM_EUR;
  const estimates = withReach
    .map((ad) => estimateAdSpend(ad, cpmEur))
    .sort((a, b) => b.spendEur.high - a.spendEur.high);
  return {
    cpmMarket,
    cpmEur,
    ads: estimates,
    advertisers: totalByAdvertiser(estimates),
    assumptions: [
      `Spend = Meta EU reach × ${IMPRESSIONS_PER_REACHED_ACCOUNT.low}–${IMPRESSIONS_PER_REACHED_ACCOUNT.high} impressions per account × ${cpmEur.low}–${cpmEur.high} € CPM (${cpmMarket} benchmark).`,
      "Only ads delivered in the EU have published reach; others have no spend estimate.",
      "An order of magnitude for planning, not observed spend.",
    ],
  };
}
