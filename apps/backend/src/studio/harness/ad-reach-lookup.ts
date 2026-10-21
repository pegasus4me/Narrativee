import type { ResearchEndpoint } from "./harness.schema";

/** EU and EEA markets, where Meta publishes per-ad reach under the DSA. */
export const EU_EEA_MARKETS: ReadonlySet<string> = new Set([
  "AT",
  "BE",
  "BG",
  "CY",
  "CZ",
  "DE",
  "DK",
  "EE",
  "ES",
  "FI",
  "FR",
  "GR",
  "HR",
  "HU",
  "IE",
  "IS",
  "IT",
  "LI",
  "LT",
  "LU",
  "LV",
  "MT",
  "NL",
  "NO",
  "PL",
  "PT",
  "RO",
  "SE",
  "SI",
  "SK",
]);
// Reuse a scraped ad detail up to this age (ScrapeCreators accepts 1d, 3d, 7d, 14d, 30d); cached reads are free.
const AD_DETAILS_CACHE_AGE = "7d";

/**
 * Scrapes one ad's public Ad Library page, which carries the DSA transparency
 * block (EU reach) without needing Narrativee's own Meta Ad Library access.
 */
export const AD_DETAILS_ENDPOINT: ResearchEndpoint = {
  id: "scrapecreators.x.v1-facebook-adlibrary-ad",
  method: "GET",
  capability: "meta-ads.library.ad-details",
  input: { queryParams: { id: "string", cache_max_age: "string" } },
  cost: { type: "per_call" },
};

/** True when Meta publishes EU reach for ads delivered in this campaign market. */
export function isEuMarket(market: string | undefined): boolean {
  return Boolean(market && EU_EEA_MARKETS.has(market));
}

/** Query for one ad's detail page. */
export function adDetailsQuery(adId: string): Record<string, string> {
  return { id: adId, cache_max_age: AD_DETAILS_CACHE_AGE };
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/** Reads the DSA EU reach from an ad detail response, or null when absent. */
export function euReachFromAdDetails(data: unknown): number | null {
  const details = record(data);
  const reach = [details.eu_transparency, details.aaa_info]
    .map((block) => record(block).eu_total_reach)
    .find(
      (value): value is number =>
        typeof value === "number" && Number.isFinite(value) && value > 0,
    );
  return reach ?? null;
}
