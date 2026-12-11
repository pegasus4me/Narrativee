import assert from "node:assert/strict";
import test from "node:test";
import type { BrandVoice } from "../src/Brand/brand-listening/brand-voice";
import { hasGroundingData, knownSignals, withKnownSignals } from "../src/studio/harness/angle-signals";

const brandVoice: BrandVoice = {
  mentions: 12,
  sentiment: { positive: 8, negative: 2, neutral: 2, mixed: 0 },
  themes: [
    {
      kind: "praise",
      topic: "picky eaters love it",
      count: 5,
      quotes: [{ text: "My picky husky finally finishes her bowl every single morning.", url: "https://www.instagram.com/p/1", source: "instagram" }],
    },
  ],
};
const marketTrends = [{ search: "air dried dog food", category: "dog food", growth: "+180%", why: "Owners look for minimally processed food." }];
const data = { brandVoice, marketTrends };

test("an angle keeps only the customer quotes and searches the brand's data backs, in their stored words", () => {
  assert.deepEqual(
    knownSignals(
      [
        { kind: "customer", label: "Picky eaters love it", detail: "finally finishes her bowl", url: null },
        { kind: "trend", label: "Air Dried Dog Food", detail: "+999%", url: "https://x" },
        { kind: "customer", label: "picky eaters love it", detail: "an invented quote", url: null },
        { kind: "trend", label: "raw dog food", detail: "+50%", url: null },
        { kind: "trend", label: "air dried dog food", detail: "+180%", url: null },
      ],
      data,
    ),
    [
      { kind: "customer", label: "picky eaters love it", detail: "My picky husky finally finishes her bowl every single morning.", url: "https://www.instagram.com/p/1" },
      { kind: "trend", label: "air dried dog food", detail: "+180%", url: null },
    ],
  );
});

test("a draft's angles lose unbacked signals, and grounding is required only when the brand has that data", () => {
  const draft = withKnownSignals(
    { summary: "s", angles: [{ id: "a", signals: [{ kind: "trend", label: "raw dog food", detail: "+50%", url: null }] }] },
    data,
  ) as { angles: { signals: unknown[] }[] };
  assert.deepEqual(draft.angles[0]!.signals, []);
  assert.equal(hasGroundingData(data), true);
  assert.equal(hasGroundingData({ marketTrends: [] }), false);
  assert.equal(hasGroundingData({}), false);
});
