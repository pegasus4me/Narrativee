import assert from "node:assert/strict";
import test from "node:test";
import { estimateCompetitorSpend } from "../src/studio/harness/ad-spend-estimate";
import type { CompetitorAd } from "../src/studio/harness/harness.schema";

function ad(overrides: Partial<CompetitorAd>): CompetitorAd {
  return {
    id: "1",
    advertiser: "Competitor",
    text: "Ad copy",
    sourceUrl: "https://www.facebook.com/ads/library/?id=1",
    landingUrl: null,
    format: "IMAGE",
    media: [],
    active: true,
    relevance: "Sells the same product type to the same audience.",
    relationship: "direct",
    ...overrides,
  };
}

test("EU reach becomes a display spend range with the market CPM", () => {
  const display = estimateCompetitorSpend(
    [
      ad({ id: "a", euReach: 100_000 }),
      ad({ id: "b", euReach: 500_000, advertiser: "Leader" }),
      ad({ id: "c", euReach: null }),
    ],
    "FR",
  );
  assert.equal(display?.cpmMarket, "FR");
  assert.deepEqual(display?.ads[1], {
    adId: "a",
    advertiser: "Competitor",
    euReach: 100_000,
    impressions: { low: 150_000, high: 250_000 },
    spendEur: { low: 600, high: 2000 },
  });
  assert.deepEqual(display?.advertisers[0], {
    advertiser: "Leader",
    estimatedAdCount: 1,
    spendEur: { low: 3000, high: 10_000 },
  });
});

test("markets outside the CPM table use the EU average", () => {
  assert.equal(
    estimateCompetitorSpend([ad({ euReach: 50_000 })], "US")?.cpmMarket,
    "EU average",
  );
});

test("no spend is estimated without Meta-published EU reach", () => {
  assert.equal(estimateCompetitorSpend([ad({ euReach: null })], "GB"), null);
});
