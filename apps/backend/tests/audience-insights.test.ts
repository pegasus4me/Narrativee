import assert from "node:assert/strict";
import test from "node:test";
import { audienceBrief, checkAudienceInsights } from "../src/studio/harness/audience-insights";
import type { BrandVoice } from "../src/Brand/brand-listening/brand-voice";

const brandVoice = {
  mentions: 3,
  sentiment: { positive: 2, negative: 1, neutral: 0, mixed: 0 },
  themes: [
    {
      kind: "complaint",
      topic: "Price",
      count: 2,
      quotes: [{ text: "Love it but it costs a fortune every month", url: "https://ig/p/1", source: "instagram" }],
    },
  ],
} as unknown as BrandVoice;
const marketTrends = [{ search: "air dried dog food", category: "dog food", growth: "+150%", why: "Owners look for minimally processed food." }];
const data = { brandVoice, marketTrends };

test("the lead reads customers and searches with their links, cut to size", () => {
  const brief = audienceBrief(data);
  assert.equal(brief.customers?.themes[0]?.quotes[0]?.url, "https://ig/p/1");
  assert.deepEqual(brief.risingSearches[0], { search: "air dried dog food", growth: "+150%", why: "Owners look for minimally processed food." });
  assert.deepEqual(brief.categoryPosts, []);
});

test("insights keep only evidence the data backs, in the stored words", () => {
  const [insight] = checkAudienceInsights(
    {
      insights: [
        { kind: "objection", insight: "Owners like it but balk at the monthly cost.", evidence: [{ kind: "customer", label: "price", detail: "costs a fortune", url: null }] },
        { kind: "desire", insight: "Owners want food that is barely processed.", evidence: [{ kind: "trend", label: "Air dried dog food", detail: "+150%", url: null }] },
      ],
    },
    data,
  );
  assert.deepEqual(insight!.evidence, [
    { kind: "customer", label: "Price", detail: "Love it but it costs a fortune every month", url: "https://ig/p/1" },
  ]);
});

test("an insight resting on invented evidence is sent back", () => {
  assert.throws(
    () =>
      checkAudienceInsights(
        {
          insights: [
            { kind: "pain", insight: "Owners hate kibble dust everywhere.", evidence: [{ kind: "customer", label: "Mess", detail: "dust everywhere", url: null }] },
            { kind: "desire", insight: "Owners want food that is barely processed.", evidence: [{ kind: "trend", label: "air dried dog food", detail: "+150%", url: null }] },
          ],
        },
        data,
      ),
    /kibble dust everywhere/,
  );
});
