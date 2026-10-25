import assert from "node:assert/strict";
import test from "node:test";
import type { CreativeRun } from "../lib/api/harness";
import {
  rankedCompetitorAds,
  researchActivity,
  researchedBrands,
  researchSteps,
} from "../lib/research-run";

function run(overrides: Partial<CreativeRun> = {}): CreativeRun {
  return {
    id: "run",
    activeAgent: null,
    status: "running",
    objective: "Launch",
    productName: "Meal shake",
    events: [
      {
        at: "2026-10-21T10:00:00Z",
        message: "Understanding the product and planning research",
      },
    ],
    sources: [],
    proposals: null,
    decisions: {},
    spentMicro: 0,
    budgetMicro: 250000,
    error: null,
    ...overrides,
  };
}

const ad = (id: string, advertiser: string) => ({
  id,
  advertiser,
  text: "",
  sourceUrl: `https://www.facebook.com/ads/library/?id=${id}`,
  landingUrl: null,
  format: null,
  media: [],
  active: true,
  relevance: "",
});

test("steps mark the first unfinished step current, or blocked when the run halted", () => {
  assert.deepEqual(
    researchSteps(run()).map((step) => step.state),
    ["current", "pending", "pending", "pending", "pending"],
  );
  const withAds = run({ competitorAds: [ad("1", "So Shape")] });
  assert.deepEqual(
    researchSteps(withAds).map((step) => step.state),
    ["done", "done", "current", "pending", "pending"],
  );
  assert.equal(
    researchSteps({ ...withAds, status: "failed" })[2]?.state,
    "blocked",
  );
  assert.equal(
    researchSteps(
      run({
        status: "awaiting_review",
        proposals: { summary: "", angles: [] },
        competitorAds: [ad("1", "A")],
        competitiveAnalysis: {
          summary: "",
          competitors: [],
          creativePatterns: [],
          performanceSignals: [],
          opportunities: [],
          limitations: [],
        },
      }),
    ).at(-1)?.state,
    "current",
  );
});

test("researched brands merge searches, ads and analysis without duplicates", () => {
  const brands = researchedBrands(
    run({
      events: [
        { at: "t", message: "Searching Meta ads of yfood" },
        { at: "t", message: "Searching Meta ads of So Shape" },
        { at: "t", message: "Searching Meta ads of YFOOD" },
      ],
      competitorAds: [ad("1", "So Shape"), ad("2", "So Shape")],
    }),
  );
  assert.deepEqual(
    brands.map(({ name, adCount }) => [name, adCount]),
    [
      ["So Shape", 2],
      ["yfood", 0],
    ],
  );
});

test("activity hides bookkeeping, collapses repeats and puts the newest first", () => {
  const items = researchActivity(
    run({
      events: [
        { at: "1", message: "Searching the web: shake repas" },
        { at: "2", message: "Condensing saved research before continuing" },
        {
          at: "3",
          message: "The creative specialist is developing angle proposals",
        },
        {
          at: "4",
          message: "The creative specialist is developing angle proposals",
        },
      ],
    }),
  );
  assert.deepEqual(
    items.map(({ agent, title, detail }) => [agent, title, detail]),
    [
      ["Milo", "Developing angle proposals", null],
      ["Atlas", "Searched the web", "shake repas"],
    ],
  );
});

test("competitor ads follow the ranking and carry reach and spend", () => {
  const ranked = rankedCompetitorAds(
    run({
      competitorAds: [ad("a", "X"), ad("b", "Y"), ad("c", "Z")],
      adRanking: {
        ads: [
          {
            rank: 1,
            adId: "b",
            advertiser: "Y",
            sourceUrl: "",
            daysRunning: 6,
            variantCount: 1,
            signal: { basis: "eu_reach", euReach: 52029 },
          },
          {
            rank: 2,
            adId: "a",
            advertiser: "X",
            sourceUrl: "",
            daysRunning: 3,
            variantCount: 1,
            signal: { basis: "delivery" },
          },
        ],
      },
      spendEstimate: {
        cpmMarket: "FR",
        cpmEur: { low: 4, high: 8 },
        ads: [
          {
            adId: "b",
            advertiser: "Y",
            euReach: 52029,
            spendEur: { low: 312, high: 1041 },
          },
        ],
      },
    }),
  );
  assert.deepEqual(
    ranked.map(({ ad, rank, euReach, spendEur }) => [
      ad.id,
      rank,
      euReach,
      spendEur?.high ?? null,
    ]),
    [
      ["b", 1, 52029, 1041],
      ["a", 2, null, null],
      ["c", null, null, null],
    ],
  );
});
