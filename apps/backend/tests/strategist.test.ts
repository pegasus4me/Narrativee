import assert from "node:assert/strict";
import test from "node:test";
import type { TimelineEvent } from "../src/Brand/brand-listening/research-timeline";
import { findingLabel, findingSource } from "../src/strategist/finding-label";
import { reviewBrand } from "../src/strategist/review-brand";
import { proposalBrief } from "../src/strategist/start-proposal";
import {
  checkReview,
  freeSlots,
  isQuiet,
  reviewInput,
  type RawReview,
  type ReviewMaterials,
} from "../src/strategist/strategist-review";

const FINDINGS: TimelineEvent[] = [
  {
    type: "trend",
    id: "trend:1",
    at: "2026-12-03T09:00:00.000Z",
    term: "dog food",
    query: "homemade dog food risks",
    growth: 0,
    isBreakout: true,
    why: "Owners worry homemade food lacks nutrients.",
    url: "https://trends.google.com/1",
  },
  {
    type: "competitor-ads",
    id: "ads:1",
    at: "2026-12-02T06:00:00.000Z",
    competitor: "Open Farm",
    count: 18,
    text: "Real fish, nothing else.",
    url: "https://www.facebook.com/ads/library/?id=1",
  },
  {
    type: "mentions",
    id: "mentions:1",
    at: "2026-12-01T08:00:00.000Z",
    source: "trustpilot",
    kind: "praise",
    topic: "health benefits",
    count: 1,
    quote: "His coat shines.",
    url: "https://www.trustpilot.com/reviews/1",
  },
];

const materials = (
  overrides: Partial<ReviewMaterials> = {},
): ReviewMaterials => ({
  brandName: "Sundays",
  customers: "Small-dog owners",
  products: [
    { id: "p1", name: "Fish Small Bites", description: "8mm fish pieces" },
  ],
  voice: { mentions: 1 },
  findings: FINDINGS,
  campaigns: [],
  openProposals: [],
  strategy: null,
  lastReviewAt: null,
  ...overrides,
});

const proposal = (
  overrides: Partial<RawReview["proposals"][number]> = {},
): RawReview["proposals"][number] => ({
  title: "Fish benefits in small bites",
  productId: "p1",
  angle: "Fish nutrition sized for small dogs.",
  whyNow: "Competitors push fish while owners search for safe homemade food.",
  evidenceIds: ["trend:1", "ads:1"],
  hypothesis:
    "If we show small bites of fish to small-dog owners, they will buy because it is easy and safe.",
  winSignal: "A better click rate than the brand's usual ads.",
  ...overrides,
});

const raw = (proposals: RawReview["proposals"]): RawReview => ({
  note: " Competitors push fish. ",
  strategy: {
    summary: "Small dogs first.",
    learnings: ["Owners want small pieces.", " "],
    watching: [],
  },
  proposals,
});

test("a finding reads as one line naming where it was seen, with its logo source", () => {
  assert.deepEqual(FINDINGS.map(findingLabel), [
    'Google Trends · "homemade dog food risks" Breakout',
    "Meta Ad Library · Open Farm launched 18 new ads",
    "Trustpilot · 1 praise about health benefits",
  ]);
  assert.deepEqual(FINDINGS.map(findingSource), [
    "google",
    "meta",
    "trustpilot",
  ]);
});

test("the model reads findings with their ids and which ones are new since the last review", () => {
  const input = JSON.parse(
    reviewInput(
      materials({ lastReviewAt: new Date("2026-12-02T00:00:00.000Z") }),
    ),
  );
  assert.deepEqual(
    input.findings.map(
      ({ id, side, isNew }: { id: string; side: string; isNew: boolean }) => [
        id,
        side,
        isNew,
      ],
    ),
    [
      ["trend:1", "trends", true],
      ["ads:1", "competitors", true],
      ["mentions:1", "customers", false],
    ],
  );
  assert.equal(input.products[0].id, "p1");
});

test("a review keeps only evidence the strategist was shown, real products and free slots", () => {
  const outcome = checkReview(
    raw([
      proposal({ evidenceIds: ["trend:1", "made-up", "trend:1"] }),
      proposal({ title: "No evidence", evidenceIds: ["made-up"] }),
      proposal({ title: "Unknown product", productId: "p9" }),
    ]),
    FINDINGS,
    new Set(["p1"]),
    2,
  );
  assert.equal(outcome.note, "Competitors push fish.");
  assert.deepEqual(outcome.strategy.learnings, ["Owners want small pieces."]);
  assert.deepEqual(
    outcome.proposals.map(({ title }) => title),
    ["Fish benefits in small bites", "Unknown product"],
  );
  assert.deepEqual(outcome.proposals[0]!.evidence, [
    {
      eventId: "trend:1",
      feed: "trends",
      source: "google",
      label: 'Google Trends · "homemade dog food risks" Breakout',
      url: "https://trends.google.com/1",
    },
  ]);
  assert.equal(
    outcome.proposals[1]!.productId,
    null,
    "an unknown product becomes brand-wide",
  );
  assert.equal(
    checkReview(raw([proposal(), proposal()]), FINDINGS, new Set(["p1"]), 1)
      .proposals.length,
    1,
  );
});

test("at most three proposals wait at once and a review adds at most two", () => {
  assert.equal(freeSlots(0), 2);
  assert.equal(freeSlots(2), 1);
  assert.equal(freeSlots(3), 0);
  assert.equal(freeSlots(5), 0);
});

test("a day with nothing new since the last review is quiet and asks nothing", async () => {
  assert.equal(isQuiet(materials()), false, "a first review always runs");
  const after = new Date("2026-12-03T10:00:00.000Z");
  assert.equal(isQuiet(materials({ lastReviewAt: after })), true);
  let asked = 0;
  const deps = {
    ask: async (_: ReviewMaterials, slots: number) => {
      asked++;
      assert.equal(slots, 1, "two proposals already wait");
      return raw([proposal()]);
    },
    saved: [] as unknown[],
    save: async (outcome: unknown) => {
      deps.saved.push(outcome);
    },
  };
  assert.deepEqual(
    await reviewBrand(materials({ lastReviewAt: after }), deps),
    { status: "quiet" },
  );
  assert.equal(asked, 0);
  const waiting = [
    { title: "a", angle: "a" },
    { title: "b", angle: "b" },
  ];
  assert.deepEqual(
    await reviewBrand(materials({ openProposals: waiting }), deps),
    { status: "reviewed", proposals: 1 },
  );
  assert.equal(deps.saved.length, 1);
});

test("a started test's brief carries the angle, why now and the win, within the research limit", () => {
  const brief = proposalBrief({ ...proposal(), whyNow: "x".repeat(2000) });
  assert.match(
    brief,
    /^Test: Fish benefits in small bites\.\nAngle: Fish nutrition sized for small dogs\.\nWhy now: x/,
  );
  assert.equal(brief.length, 1000);
});

test("the review reads how each angle of a campaign's newest round did on Meta", () => {
  const input = JSON.parse(
    reviewInput(
      materials({
        campaigns: [
          {
            title: "Brain Wash",
            progress: { adsMade: 3 },
            latestRound: {
              title: "Round 1",
              currency: "EUR",
              angles: [
                {
                  title: "Four mushrooms",
                  family: "demonstration",
                  format: "stat_callout",
                  missingBelief: "disbelief",
                  hook: "Four mushrooms. Names included.",
                  otherHooks: ["Meet the four"],
                  hypothesis: "Names lift clicks.",
                  verdict: "winning",
                  spend: 210,
                  purchases: 9,
                  roas: 3.1,
                },
              ],
            },
          },
        ],
      }),
    ),
  );
  assert.deepEqual(input.campaigns[0].latestRound.angles, [
    {
      title: "Four mushrooms",
      hook: "Four mushrooms. Names included.",
      format: "stat_callout",
      missingBelief: "disbelief",
      verdict: "winning",
      spend: 210,
      purchases: 9,
      roas: 3.1,
    },
  ]);
});
