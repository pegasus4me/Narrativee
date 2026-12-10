import type { CreativeRun } from "@/lib/api/harness";

/** A selected competitor ad with its investment rank and the signals behind it. */
export type RankedAd = NonNullable<CreativeRun["adRanking"]>["ads"][number];
type Translate = (key: string) => string;

/** The best-ranked ad of each advertiser: one brand's variants of one ad would otherwise fill the list. */
export function topAdPerAdvertiser(ads: readonly RankedAd[]): RankedAd[] {
  const seen = new Set<string>();
  return ads.filter(
    ({ advertiser }) => !seen.has(advertiser) && !!seen.add(advertiser),
  );
}
/** Why one ad ranks high, in the signals the research measured. */
export function rankedAdSignal(ad: RankedAd, t: Translate): string {
  return [
    ad.signal.basis === "eu_reach"
      ? `${ad.signal.euReach.toLocaleString()} ${t("people reached in the EU")}`
      : null,
    ad.daysRunning != null ? `${ad.daysRunning} ${t("days running")}` : null,
    ad.variantCount > 1 ? `${ad.variantCount} ${t("live versions")}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

