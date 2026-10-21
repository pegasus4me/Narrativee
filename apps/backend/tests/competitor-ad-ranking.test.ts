import assert from "node:assert/strict";
import test from "node:test";
import {
  countCreativeVariants,
  daysRunning,
  rankCompetitorAds,
} from "../src/studio/harness/competitor-ad-ranking";
import type { CompetitorAd } from "../src/studio/harness/harness.schema";

const NOW = new Date("2026-10-21T00:00:00Z");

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

test("days running stops at the delivery end date", () => {
  assert.equal(daysRunning(ad({ startedAt: "2026-10-01T00:00:00Z" }), NOW), 20);
  assert.equal(
    daysRunning(
      ad({
        startedAt: "2026-10-01T00:00:00Z",
        endedAt: "2026-10-11T00:00:00Z",
      }),
      NOW,
    ),
    10,
  );
  assert.equal(daysRunning(ad({ startedAt: null }), NOW), null);
});

test("variants count identical copy from the same advertiser or the provider grouping", () => {
  const original = ad({ id: "1", text: "Same  hook" });
  const observed = [
    original,
    ad({ id: "2", text: "same hook" }),
    ad({ id: "3", text: "Same hook", advertiser: "Other brand" }),
    ad({ id: "4", text: "Different hook" }),
  ];
  assert.equal(countCreativeVariants(original, observed), 2);
  assert.equal(countCreativeVariants(ad({ variantCount: 7 }), observed), 7);
});

test("EU reach ranks first, then days running × variants", () => {
  const observed = [
    ad({ id: "dup-a", text: "Evergreen", startedAt: "2026-09-21T00:00:00Z" }),
    ad({ id: "dup-b", text: "Evergreen" }),
    ad({ id: "dup-c", text: "Evergreen" }),
  ];
  const ranking = rankCompetitorAds(
    [
      ad({ id: "old", text: "Old", startedAt: "2026-08-22T00:00:00Z" }),
      ad({ id: "small-reach", text: "Small", euReach: 10_000 }),
      observed[0]!,
      ad({ id: "big-reach", text: "Big", euReach: 500_000 }),
      ad({ id: "unknown", text: "Unknown" }),
    ],
    observed,
    NOW,
  );
  assert.deepEqual(
    ranking.ads.map(({ adId, investmentScore }) => [adId, investmentScore]),
    [
      ["big-reach", 0],
      ["small-reach", 0],
      // 30 days × 3 variants outranks 60 days × 1 variant.
      ["dup-a", 90],
      ["old", 60],
      ["unknown", 0],
    ],
  );
  assert.equal(ranking.ads[0]?.rank, 1);
  assert.deepEqual(ranking.ads[0]?.signal, {
    basis: "eu_reach",
    euReach: 500_000,
  });
  assert.equal(ranking.ads[2]?.variantCount, 3);
});
