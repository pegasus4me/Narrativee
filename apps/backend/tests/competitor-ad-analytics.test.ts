import assert from "node:assert/strict";
import test from "node:test";
import {
  adCtas,
  adFormat,
  adOffers,
} from "../src/studio/harness/ad-copy-signals";
import { buildCompetitorAdAnalytics } from "../src/studio/harness/competitor-ad-analytics";
import { rankCompetitorAds } from "../src/studio/harness/competitor-ad-ranking";
import type {
  CompetitiveAnalysis,
  CompetitorAd,
} from "../src/studio/harness/harness.schema";

const NOW = new Date("2026-10-21T00:00:00Z");

function ad(overrides: Partial<CompetitorAd> & { id: string }): CompetitorAd {
  return {
    advertiser: "Rival Greens",
    text: "Ad copy",
    sourceUrl: `https://www.facebook.com/ads/library/?id=${overrides.id}`,
    landingUrl: null,
    format: "IMAGE",
    media: [],
    active: true,
    relevance: "Sells the same product type to the same audience.",
    relationship: "direct",
    ...overrides,
  };
}

const ads = [
  ad({
    id: "1",
    text: "Ton rituel du matin sans sucre. -20% avec le code GREEN, découvrez la poudre.",
    format: "VIDEO",
    euReach: 90_000,
  }),
  ad({
    id: "2",
    advertiser: "Verde Labs",
    text: "Rituel du matin : 1 dose de poudre sans sucre. Livraison offerte, commandez.",
    startedAt: "2026-09-01T00:00:00Z",
  }),
  ad({
    id: "3",
    advertiser: "Verde Labs",
    text: "Le goût des légumes, enfin bon. Essayez Verde à 29 €.",
    format: "CAROUSEL",
    startedAt: "2026-10-20T00:00:00Z",
  }),
];
const ranking = rankCompetitorAds(ads, ads, NOW);

test("copy signals cover offers, CTAs and formats in the ad's language", () => {
  assert.deepEqual(adOffers("-20% avec le code GREEN"), [
    "Percentage discount",
    "Promo code",
  ]);
  assert.deepEqual(adOffers("100% naturel"), []);
  assert.deepEqual(adOffers("Livraison offerte dès 29 €"), [
    "Free shipping",
    "Price shown",
  ]);
  assert.deepEqual(adCtas("Commandez maintenant"), ["Shop / buy"]);
  assert.equal(adFormat({ format: "MULTI_IMAGES" }), "carousel");
  assert.equal(adFormat({ format: null }), "other");
});

test("analytics tie shared keywords and phrases to the investment rank", () => {
  const analytics = buildCompetitorAdAnalytics(ads, ranking);
  const keyword = analytics.keywords.find(({ label }) => label === "rituel");
  assert.deepEqual(keyword?.adIds, ["1", "2"]);
  assert.equal(keyword?.bestRank, 1);
  assert.equal(keyword?.euReach, 90_000);
  assert.ok(analytics.phrases.some(({ label }) => label === "sans sucre"));
  // Advertiser names and function words never become keywords.
  assert.ok(
    !analytics.keywords.some(({ label }) => ["verde", "avec"].includes(label)),
  );
  assert.deepEqual(analytics.formats.map(({ label }) => label).sort(), [
    "carousel",
    "image",
    "video",
  ]);
  assert.equal(analytics.hooks[0]?.text, "Ton rituel du matin sans sucre.");
  assert.deepEqual(analytics.themes, []);
  assert.ok(analytics.topSignals.every((signal) => signal.adIds.length >= 2));
});

test("themes come from validated creative patterns and land on each advertiser", () => {
  const analysis = {
    creativePatterns: [
      {
        pattern: "Morning ritual",
        observation: "Both brands frame greens as a morning habit.",
        adIds: ["1", "2"],
        sourceUrls: [ads[0]!.sourceUrl],
      },
    ],
  } satisfies Pick<CompetitiveAnalysis, "creativePatterns">;
  const analytics = buildCompetitorAdAnalytics(ads, ranking, analysis);
  assert.deepEqual(analytics.themes[0]?.advertisers, [
    "Rival Greens",
    "Verde Labs",
  ]);
  assert.deepEqual(
    analytics.advertisers.map(({ advertiser, themes }) => [advertiser, themes]),
    [
      ["Rival Greens", ["Morning ritual"]],
      ["Verde Labs", ["Morning ritual"]],
    ],
  );
});
