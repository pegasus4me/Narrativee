import assert from "node:assert/strict";
import test from "node:test";
import { angleEvidence } from "../app/components/studio/research/angle-evidence";
import type { CreativeAngle, CreativeRun } from "../lib/api/harness";

const angle: CreativeAngle = {
  id: "a",
  title: "Real beef",
  audience: "Active dog owners",
  problem: "Kibble feels fake",
  message: "Air-dried beef",
  hook: "Just beef",
  visualDirection: "Dog mid-run",
  rationale: "Owners ask for real meat",
  hypothesis: "A single-ingredient hook lifts CTR",
  sourceUrls: ["https://ads/1", "https://ads/2", "https://ads/3", "https://unknown"],
  signals: [
    { kind: "customer", label: "Ingredients", detail: "Finally real meat", url: "https://ig/p/1" },
    { kind: "trend", label: "air dried dog food", detail: "+150%", url: null },
  ],
};
const ad = (id: string, advertiser: string) => ({
  id,
  advertiser,
  text: "",
  sourceUrl: `https://ads/${id}`,
  landingUrl: null,
  format: "IMAGE",
  media: [],
  active: true,
  relevance: "",
});
const competitorAds: CreativeRun["competitorAds"] = [
  ad("1", "Open Farm"),
  ad("2", "Open Farm"),
  ad("3", "ZIWI"),
];

test("customer words and searches come first, then one line per cited advertiser", () => {
  assert.deepEqual(angleEvidence(angle, competitorAds), [
    { kind: "customer", topic: "Ingredients", quote: "Finally real meat", url: "https://ig/p/1" },
    { kind: "trend", search: "air dried dog food", growth: "+150%" },
    { kind: "competitor", advertiser: "Open Farm", url: "https://ads/1" },
    { kind: "competitor", advertiser: "ZIWI", url: "https://ads/3" },
  ]);
});

test("an angle from before signals lists only its competitor ads", () => {
  const { signals: _signals, ...older } = angle;
  assert.deepEqual(
    angleEvidence(older, competitorAds).map(({ kind }) => kind),
    ["competitor", "competitor"],
  );
});
