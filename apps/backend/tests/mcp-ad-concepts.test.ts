import assert from "node:assert/strict";
import test from "node:test";
import type { AdReference } from "../src/ad-references/ad-references.types";
import { buildAdConcepts, launchWaves, summarizeAccount } from "../src/mcp/winners/ad-concepts";

const DAY_MS = 86_400_000;
const NOW = Date.parse("2026-12-03T12:00:00.000Z");
const ad = (id: string, daysAgo: number, text: string, copies = 1, format = "VIDEO"): AdReference => ({
  id,
  advertiser: "Brand",
  text,
  imageUrl: null,
  videoUrl: null,
  sourceUrl: `https://www.facebook.com/ads/library/?id=${id}`,
  active: true,
  startedAt: new Date(NOW - daysAgo * DAY_MS).toISOString(),
  copies,
  format,
  landingUrl: "https://www.brand.com/products/x/?utm_source=meta",
});

test("launch waves split on gaps over a week", () => {
  assert.equal(launchWaves([0, DAY_MS, 30 * DAY_MS]), 2);
  assert.equal(launchWaves([0]), 1);
});

test("concepts are classified from delivery, age, copies and relaunches", () => {
  // Order is Meta's impression order: a is rank 1.
  const ads = [
    ad("a", 120, "Old winner copy", 4),
    ad("b", 5, "Fresh push copy", 3),
    ad("c", 3, "Hot new one-off"),
    ad("d", 100, "Evergreen low delivery"),
    ad("e", 40, "Middle"),
    ad("f", 2, "Late test 1"),
    ad("g", 2, "Late test 2"),
    ad("h", 2, "Late test 3"),
    ad("i", 2, "Late test 4"),
  ];
  const status = Object.fromEntries(
    buildAdConcepts(ads, NOW).map((concept) => [concept.leadAdId, concept.status]),
  );
  assert.equal(status.a, "proven");
  assert.equal(status.b, "scaling");
  assert.equal(status.c, "scaling", "a top-5 recent ad is being pushed");
  assert.equal(status.d, "long_runner");
  assert.equal(status.i, "testing");
});

test("ads with the same copy merge into one concept and keep the best rank", () => {
  const concepts = buildAdConcepts(
    [ad("x", 10, "Same copy!"), ad("y", 70, "same copy"), ad("z", 1, "Other")],
    NOW,
  );
  const merged = concepts.find((concept) => concept.ads === 2);
  assert.ok(merged);
  assert.equal(merged.bestRank, 1);
  assert.equal(merged.waves, 2);
  assert.deepEqual(merged.landingPages, ["brand.com/products/x"]);
});

test("account summary counts launches per week and creator-style ads", () => {
  const ads = [ad("a", 1, "AD| my dog loves it"), ad("b", 8, "Plain copy")];
  const summary = summarizeAccount(ads, buildAdConcepts(ads, NOW), NOW);
  assert.deepEqual(summary.launchesPerWeek.slice(0, 2), [1, 1]);
  assert.equal(summary.creatorShareAll, 0.5);
});
