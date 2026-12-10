import type { AdFormat, AdTotal, MetaAd } from "./meta-ads";

// An ad needs real spend before its results say anything: twice the account's cost per sale, never under this floor.
export const MIN_SPEND_FLOOR = 50;
const SALES_TO_JUDGE = 2;
// Well above or below the account's own average, so noise around it is not called a win or a loss.
export const WINNER_RATIO = 1.2;
export const LOSER_RATIO = 0.6;
const ADS_PER_LIST = 8;
const COPY_CHARS = 300;

/** One past ad as the strategist reads it: its copy and what it returned. */
export interface HistoryAd {
  readonly adId: string;
  readonly name: string;
  readonly format: AdFormat;
  readonly body: string;
  readonly headline: string;
  readonly spend: number;
  readonly purchases: number;
  /** Purchase value ÷ spend; null when it spent nothing. */
  readonly roas: number | null;
  /** Link clicks ÷ impressions. */
  readonly linkCtr: number | null;
  /** 3-second plays ÷ impressions, for video ads only. */
  readonly hookRate: number | null;
}

/** Results of one format across the account. */
export interface FormatResult {
  readonly format: AdFormat;
  readonly ads: number;
  readonly spend: number;
  readonly roas: number | null;
}

/** What the brand's own Meta account says worked and failed over a period. */
export interface AccountHistory {
  readonly since: string;
  readonly until: string;
  readonly currency: string;
  /** Ads that spent in the period. */
  readonly ads: number;
  readonly spend: number;
  readonly purchases: number;
  readonly roas: number | null;
  readonly costPerPurchase: number | null;
  readonly linkCtr: number | null;
  readonly hookRate: number | null;
  /** Spend an ad needs before it is judged a winner or a loser. */
  readonly minSpendToJudge: number;
  /** ROAS when the account tracks purchases; link CTR otherwise. */
  readonly judgedBy: "roas" | "linkCtr";
  /** Well above the account's average, biggest spend first: what scaled. */
  readonly winners: readonly HistoryAd[];
  /** Well below it, biggest spend first: what cost the most to learn. */
  readonly losers: readonly HistoryAd[];
  readonly formats: readonly FormatResult[];
}

interface Totals {
  spend: number;
  impressions: number;
  linkClicks: number;
  videoViews: number;
  videoImpressions: number;
  purchases: number;
  purchaseValue: number;
}

const ratio = (part: number, whole: number): number | null =>
  whole > 0 ? part / whole : null;
const round = (value: number | null, digits = 2): number | null =>
  value === null ? null : Number(value.toFixed(digits));

function sum(
  rows: readonly AdTotal[],
  isVideo: (adId: string) => boolean,
): Totals {
  const totals: Totals = {
    spend: 0,
    impressions: 0,
    linkClicks: 0,
    videoViews: 0,
    videoImpressions: 0,
    purchases: 0,
    purchaseValue: 0,
  };
  for (const row of rows) {
    totals.spend += row.spend;
    totals.impressions += row.impressions;
    totals.linkClicks += row.linkClicks;
    totals.purchases += row.purchases;
    totals.purchaseValue += row.purchaseValue;
    if (!isVideo(row.adId)) continue;
    totals.videoViews += row.videoViews;
    totals.videoImpressions += row.impressions;
  }
  return totals;
}

const cut = (text: string): string =>
  text.length > COPY_CHARS ? `${text.slice(0, COPY_CHARS - 1)}…` : text;

/**
 * Reads the account's past ads against its own average: the baseline, the winners worth
 * building on, the losers not to repeat, and how each format did. Pure, so it is tested directly.
 */
export function accountHistory(
  period: { since: string; until: string },
  totals: readonly AdTotal[],
  ads: readonly MetaAd[],
): AccountHistory {
  const byId = new Map(ads.map((ad) => [ad.id, ad]));
  const spent = totals.filter((row) => row.spend > 0);
  const formatOf = (adId: string): AdFormat =>
    byId.get(adId)?.format ?? "image";
  const account = sum(spent, (adId) => formatOf(adId) === "video");
  const roas = ratio(account.purchaseValue, account.spend);
  const costPerPurchase = ratio(account.spend, account.purchases);
  const judgedBy = account.purchases > 0 ? "roas" : "linkCtr";
  const minSpendToJudge = Math.max(
    MIN_SPEND_FLOOR,
    (costPerPurchase ?? 0) * SALES_TO_JUDGE,
  );
  const historyAd = (row: AdTotal): HistoryAd => {
    const ad = byId.get(row.adId);
    const format = formatOf(row.adId);
    return {
      adId: row.adId,
      name: ad?.name ?? "",
      format,
      body: cut(ad?.body ?? ""),
      headline: ad?.headline ?? "",
      spend: Math.round(row.spend),
      purchases: row.purchases,
      roas: round(ratio(row.purchaseValue, row.spend)),
      linkCtr: round(ratio(row.linkClicks, row.impressions), 4),
      hookRate:
        format === "video"
          ? round(ratio(row.videoViews, row.impressions), 4)
          : null,
    };
  };
  const score = (ad: HistoryAd) =>
    (judgedBy === "roas" ? ad.roas : ad.linkCtr) ?? 0;
  const baseline =
    (judgedBy === "roas"
      ? roas
      : ratio(account.linkClicks, account.impressions)) ?? 0;
  const judged = spent
    .filter((row) => row.spend >= minSpendToJudge)
    .map(historyAd)
    .sort((a, b) => b.spend - a.spend);
  const formats = (["image", "video", "carousel"] as const).flatMap(
    (format) => {
      const rows = spent.filter((row) => formatOf(row.adId) === format);
      if (!rows.length) return [];
      const total = sum(rows, () => false);
      return [
        {
          format,
          ads: rows.length,
          spend: Math.round(total.spend),
          roas: round(ratio(total.purchaseValue, total.spend)),
        },
      ];
    },
  );
  return {
    ...period,
    currency: spent[0]?.currency ?? "USD",
    ads: spent.length,
    spend: Math.round(account.spend),
    purchases: account.purchases,
    roas: round(roas),
    costPerPurchase: round(costPerPurchase),
    linkCtr: round(ratio(account.linkClicks, account.impressions), 4),
    hookRate: round(ratio(account.videoViews, account.videoImpressions), 4),
    minSpendToJudge: Math.round(minSpendToJudge),
    judgedBy,
    winners: judged
      .filter((ad) => score(ad) >= baseline * WINNER_RATIO && score(ad) > 0)
      .slice(0, ADS_PER_LIST),
    losers: judged
      .filter((ad) => score(ad) <= baseline * LOSER_RATIO)
      .slice(0, ADS_PER_LIST),
    formats,
  };
}
