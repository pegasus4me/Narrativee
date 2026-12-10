import assert from "node:assert/strict";
import test from "node:test";
import type { AccountHistory } from "../src/meta/account-history";
import type { PerformanceMetrics } from "../src/meta/creative-report";
import type { ProductResearch } from "../src/product-research";
import type { AgentResponseRequest } from "../src/studio/agent-collaboration";
import { staticAdFormat } from "../src/studio/harness/ad-formats";
import {
  judgeAngles,
  previousRoundOf,
} from "../src/studio/harness/angle-results";
import type {
  AngleAdStatus,
  AngleAds,
} from "../src/studio/harness/angle-ads.types";
import { runHarnessEngine } from "../src/studio/harness/harness.engine";
import {
  initialState,
  type HarnessContext,
  type HarnessState,
} from "../src/studio/harness/harness.schema";
import { makeAngleAds } from "../src/studio/harness/make-angle-ads";
import { nextRoundBrief } from "../src/studio/harness/next-round";
import {
  competitorContext,
  fixture,
  meterResearch,
  proposals,
} from "./harness-fixture";

// The whole campaign loop with fake AI, treg, Meta and image making: no network, no credits.

const BUYER_PAIN = "My curls go flat by noon no matter what cream I use";
const buyerResearch: ProductResearch = {
  query: "curl cream",
  quotes: [
    {
      source: "amazon",
      where: "Amazon · Curl cream",
      about: "competitor",
      text: BUYER_PAIN,
      rating: 2,
      likes: 12,
      url: "https://amazon.example/review/1",
      kind: "pain",
    },
    {
      source: "reddit",
      where: "r/curlyhair · Best cream?",
      about: "category",
      text: "I want defined curls without the crunchy feel",
      rating: null,
      likes: 40,
      url: "https://reddit.example/thread/1",
      kind: "desire",
    },
  ],
  read: { trustpilot: 0, amazon: 1, reddit: 1, tiktok: 0 },
  failed: [],
};

const ACCOUNT_WINNER_HEADLINE = "Day-3 curls, still bouncing";
const accountHistory: AccountHistory = {
  since: "2025-12-01",
  until: "2026-12-01",
  currency: "EUR",
  ads: 12,
  spend: 4000,
  purchases: 90,
  roas: 2,
  costPerPurchase: 44.4,
  linkCtr: 0.012,
  hookRate: null,
  minSpendToJudge: 89,
  judgedBy: "roas",
  winners: [
    {
      adId: "w1",
      name: "Day 3 curls",
      format: "image",
      body: "Wash on Sunday, still defined on Wednesday.",
      headline: ACCOUNT_WINNER_HEADLINE,
      spend: 900,
      purchases: 40,
      roas: 3.4,
      linkCtr: 0.02,
      hookRate: null,
    },
  ],
  losers: [],
  formats: [{ format: "image", ads: 12, spend: 4000, roas: 2 }],
};

// Each insight copies a voice's where and words, as the engine checks.
const audienceInsights = {
  insights: buyerResearch.quotes.map((quote) => ({
    kind: quote.kind,
    insight: `Buyers say: ${quote.text}`,
    evidence: [
      { kind: "voice", label: quote.where, detail: quote.text, url: quote.url },
    ],
  })),
};

// With buyer voices, every angle must rest on one, quoted exactly.
const voicedProposals = {
  ...proposals,
  angles: proposals.angles.map((angle) => ({
    ...angle,
    signals: [audienceInsights.insights[0]!.evidence[0]!],
  })),
};

/** One engine run that records every request the fake model received. */
async function playRound(options: {
  context: HarnessContext;
  directions?: readonly string[];
  research?: boolean;
}): Promise<{ state: HarnessState; requests: AgentResponseRequest[] }> {
  const f = fixture(
    options.research ? { audienceInsights, angles: voicedProposals } : {},
  );
  const requests: AgentResponseRequest[] = [];
  const state = initialState();
  await runHarnessEngine({
    ...f,
    respond: (request) => {
      requests.push(request);
      return f.respond(request);
    },
    runId: "run",
    userId: "owner",
    objective: "Launch our hair cream in France",
    context: options.context,
    budgetMicro: 250000,
    state,
    active: async () => {},
    save: async () => {},
    meterResearch,
    ...(options.research
      ? {
          researchProduct: async () => buyerResearch,
          readAccountHistory: async () => accountHistory,
        }
      : {}),
    readSteering: async () =>
      (options.directions ?? []).map((text) => ({ at: "2026-12-08", text })),
  });
  return { state, requests };
}

const sentTo = (
  requests: readonly AgentResponseRequest[],
  agent: string,
): string =>
  requests
    .filter((request) => request.agent === agent)
    .map((request) => JSON.stringify([request.system, request.input]))
    .join("\n");

test("two rounds: research, ads, Meta verdicts, then a next round built on them", async () => {
  process.env.TREG_TOKEN = "test-token";

  // Round 1: buyer voices and the account's own winners reach both agents.
  const round1 = await playRound({
    context: competitorContext,
    research: true,
  });
  const angles = round1.state.proposals!.angles;
  assert.deepEqual(round1.state.productResearch, buyerResearch);
  assert.deepEqual(round1.state.accountHistory, accountHistory);
  assert.ok(angles.length > 0 && angles.every(({ format }) => format));
  const lead1 = sentTo(round1.requests, "brand");
  const creator1 = sentTo(round1.requests, "creator");
  for (const sent of [lead1, creator1]) {
    assert.ok(sent.includes(BUYER_PAIN), "buyer pain reaches the agent");
    assert.ok(
      sent.includes(ACCOUNT_WINNER_HEADLINE),
      "the account's winner reaches the agent",
    );
  }

  // Ads: one creative per angle, briefed with its chosen format.
  const angleAds: Record<string, AngleAdStatus> = {};
  const briefs: string[] = [];
  const made = await makeAngleAds(
    {
      runId: "run",
      projectId: "round-1",
      brandId: "brand",
      userId: "owner",
      productId: "product",
      angles,
      candidates: [],
    },
    {
      setStatus: async (angleId, status) => {
        angleAds[angleId] = status;
      },
      productPhotoIds: async () => ["photo"],
      importReference: async () => "reference",
      makeAd: async (brief) => {
        briefs.push(brief);
        return [`asset-${briefs.length}`];
      },
      isFinal: () => false,
      endsJob: () => false,
    },
  );
  assert.deepEqual(made, { made: angles.length, failed: 0 });
  assert.ok(
    briefs.every((brief) =>
      brief.includes(`Ad format: ${staticAdFormat("bold_headline")!.label}`),
    ),
  );

  // Meta: first angle wins (ROAS 3 vs 2), second loses (0.5), third is flat (2).
  const [winner, loser, flat] = angles;
  assert.ok(winner && loser && flat);
  const spent = (value: number): PerformanceMetrics => ({
    spend: 200,
    purchases: Math.round(value / 50),
    purchaseValue: value,
  });
  // Each angle made two ads (its best hook and its runner-up); their results add up.
  assert.equal(briefs.length, angles.length * 2);
  assert.ok(
    angles.every(({ id }) => {
      const assetIds = (angleAds[id] as { assetIds?: string[] }).assetIds;
      return assetIds?.length === 2;
    }),
  );
  const byAsset = new Map(
    [600, 600, 100, 100, 400, 400].map((value, index) => [
      `asset-${index + 1}`,
      spent(value),
    ]),
  );
  const results = judgeAngles(
    angles.map(({ id }) => id),
    angleAds as AngleAds,
    byAsset,
    accountHistory,
  );
  assert.deepEqual(
    results.map(({ verdict }) => verdict),
    ["winning", "losing", "flat"],
  );
  const brief = nextRoundBrief(angles, results, accountHistory.roas);
  assert.ok(brief);
  assert.match(brief, new RegExp(`Build on "${winner.title}"`));
  assert.match(brief, /try the hook "Discover our product"/);
  assert.match(brief, new RegExp(`Drop "${loser.title}"`));
  assert.match(brief, new RegExp(`Push "${flat.title}"`));

  // Round 2: the verdicts, the winner's next hook and the brief reach both agents.
  const previous = previousRoundOf("Round 1", "EUR", angles, results);
  assert.deepEqual(previous.angles[0]?.otherHooks, ["Discover our product"]);
  const round2 = await playRound({
    context: { ...competitorContext, previousRounds: [previous] },
    directions: [brief],
  });
  assert.deepEqual(round2.state.directions, [brief]);
  for (const sent of [
    sentTo(round2.requests, "brand"),
    sentTo(round2.requests, "creator"),
  ]) {
    assert.ok(sent.includes('\\"verdict\\":\\"winning\\"'), "verdicts reach");
    assert.ok(sent.includes('\\"verdict\\":\\"losing\\"'));
    assert.ok(sent.includes("Discover our product"), "next hook reaches");
    assert.ok(sent.includes("which beat the account average"), "brief reaches");
  }
});
