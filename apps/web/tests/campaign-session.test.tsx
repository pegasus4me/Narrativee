import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { LanguageContext } from "../app/components/providers/language-context";
import RoundFeed from "../app/components/campaign-session/RoundFeed";
import PlanRail from "../app/components/campaign-session/PlanRail";
import { roundSession } from "../app/components/campaign-session/session-steps";
import type { CreativeRun } from "../lib/api/harness";

const run = {
  id: "run",
  status: "completed",
  directions: [
    { at: "2026-12-06T10:00:00Z", text: "Test the habit you won't quit" },
  ],
  audienceInsights: [
    {
      kind: "pain",
      insight: "They quit greens powders.",
      evidence: [
        {
          kind: "customer",
          label: "Powders",
          detail: "never finished a bag",
          url: "https://ig/p/1",
        },
      ],
    },
  ],
  competitorAds: [
    {
      id: "1",
      advertiser: "AG1",
      text: "One scoop, 75 ingredients",
      sourceUrl: "https://ads/1",
    },
  ],
  adRanking: {
    ads: [
      {
        adId: "1",
        advertiser: "AG1",
        signal: { basis: "longevity" },
        daysRunning: 140,
        variantCount: 9,
      },
    ],
  },
  competitiveAnalysis: {
    opportunities: [
      {
        opportunity: "Speak to people who quit",
        rationale: "No one does.",
        sourceUrls: [],
      },
    ],
  },
  proposals: {
    summary: "",
    angles: [
      {
        id: "a",
        title: "For people who quit powders",
        missingBelief: "tried_before",
        message: "No shaker, no quitting.",
        hook: "Bought the powder. Used it twice.",
        sourceUrls: ["https://ads/1"],
        hookOptions: [
          {
            text: "Bought the powder. Used it twice.",
            score: 5,
            reason: "Their words.",
          },
          { text: "The easiest greens", score: 2, reason: "Generic." },
        ],
      },
    ],
  },
  angleAds: { a: { state: "done" } },
} as unknown as CreativeRun;
const actions = {
  products: [],
  busy: false,
  onChooseProduct: () => undefined,
  onStart: () => undefined,
  onRetryRun: () => undefined,
  onRetryAds: () => undefined,
  onNextRound: () => undefined,
};
const render = (node: React.ReactNode): string =>
  renderToStaticMarkup(
    <LanguageContext.Provider
      value={{ language: "en", setLanguage: () => {}, t: (value) => value }}
    >
      {node}
    </LanguageContext.Provider>,
  );

test("a finished round reads as the strategist's work, from the brief to the launch", () => {
  const round = roundSession({
    run,
    hasProduct: true,
    pendingBrief: "",
    adCount: 0,
  });
  const html = render(
    <RoundFeed
      items={round.items}
      run={run}
      creatives={[]}
      actions={actions}
    />,
  );
  for (const expected of [
    "Test the habit you won&#x27;t quit",
    "Read your customers and the market: 1 insights",
    "They quit greens powders.",
    "What stands out from your customers: They quit greens powders.",
    "Studied 1 live ads from 1 competitors",
    "140 days running",
    "The opening I see: Speak to people who quit. Here&#x27;s what I&#x27;d test.",
    "Placed 1 bets",
    "Wrote and scored 2 hooks",
    "Used in the ad",
    "Doubt it removes: I&#x27;ve tried this before",
  ])
    assert.ok(html.includes(expected), expected);
});

test("the finished ads come right after the brief and the research folds away", () => {
  const html = render(
    <RoundFeed
      items={[
        { kind: "you", key: "brief", text: "Test the habit you won't quit" },
        { kind: "step", key: "customers", id: "customers", state: "done" },
        { kind: "step", key: "ads", id: "ads", state: "done" },
      ]}
      run={run}
      creatives={[]}
      actions={actions}
    />,
  );
  assert.ok(html.indexOf("Made 0 ads") < html.indexOf("Read your customers"));
  assert.ok(html.indexOf("Made 0 ads") > html.indexOf("habit you won"));
  assert.match(html, /<details><summary[^>]*>.*Read your customers/);
});

test("the plan names what the round waits on and what a win looks like", () => {
  const round = roundSession({
    run,
    hasProduct: true,
    pendingBrief: "",
    adCount: 1,
  });
  const html = render(
    <PlanRail
      round={2}
      plan={round.plan}
      need={round.need}
      winSignal="beats the control on cost per sub"
    />,
  );
  assert.match(html, /Plan · round 2/);
  assert.match(html, /Launch the ads/);
  assert.match(html, /A win(<!-- -->)?:<\/span> (<!-- -->)?beats the control/);
});

test("the customers step says where buyers were read and what could not be read", async () => {
  const { default: VoicesRead } = await import(
    "../app/components/campaign-session/VoicesRead"
  );
  const html = render(
    <VoicesRead
      research={{
        query: "air dried dog food",
        read: { trustpilot: 38, amazon: 120, reddit: 0, tiktok: 52 },
        failed: ["reddit"],
      }}
    />,
  );
  assert.match(
    html,
    /Trustpilot 38 · Amazon 120 · TikTok 52 · searched “air dried dog food”/,
  );
  assert.match(html, /Could not read(<!-- -->)?:(<!-- -->)? (<!-- -->)?Reddit/);
});

test("the account read names what the next round builds on, or asks to connect Meta", async () => {
  const { default: AccountRead } = await import(
    "../app/components/campaign-session/AccountRead"
  );
  const html = render(
    <AccountRead
      history={{
        currency: "USD",
        ads: 143,
        spend: 48200,
        roas: 2.1,
        judgedBy: "roas",
        winners: [
          {
            adId: "1",
            name: "Picky eater UGC",
            spend: 9000,
            roas: 3.4,
            linkCtr: 0.02,
          },
        ],
        losers: [],
      }}
    />,
  );
  assert.match(html, /143 ads · \$48,200 spent · ROAS 2\.1×/);
  assert.match(
    html,
    /Building on(<!-- -->)?:(<!-- -->)? (<!-- -->)?“Picky eater UGC”/,
  );
  assert.doesNotMatch(html, /Not repeating/);
  assert.match(
    render(<AccountRead history={null} />),
    /href="\/workspace\/integrations"/,
  );
});

test("once its ads spend, the round shows each bet's verdict instead of asking to launch", async () => {
  const { default: ResultsOutput } = await import(
    "../app/components/campaign-session/ResultsOutput"
  );
  const live = {
    ...run,
    angleAds: { a: { state: "done", basedOn: [] } },
    roundResults: {
      currency: "USD",
      angles: [
        { angleId: "a", verdict: "winning", spend: 200, purchases: 4, roas: 3 },
      ],
    },
  } as unknown as CreativeRun;
  const round = roundSession({
    run: live,
    hasProduct: true,
    pendingBrief: "",
    adCount: 1,
  });
  // The latest round, once judged, offers the next one; an earlier round is simply done.
  assert.deepEqual(round.need, { kind: "next-round", won: 1, lost: 0 });
  assert.equal(round.plan.find(({ id }) => id === "results")?.state, "done");
  assert.equal(round.plan.find(({ id }) => id === "next")?.state, "waiting");
  const past = roundSession({
    run: live,
    hasProduct: true,
    pendingBrief: "",
    adCount: 1,
    isLatest: false,
  });
  assert.equal(past.need, null);
  assert.equal(past.status, "done");
  const html = render(<ResultsOutput run={live} />);
  assert.match(html, /For people who quit powders/);
  assert.match(html, /Winning/);
  assert.match(html, /\$200 spent · 4 sales · ROAS 3\.0×/);

  const early = {
    ...live,
    roundResults: {
      currency: "USD",
      angles: [
        {
          angleId: "a",
          verdict: "too_early",
          spend: 20,
          purchases: 0,
          roas: 0,
        },
      ],
    },
  } as unknown as CreativeRun;
  const watching = roundSession({
    run: early,
    hasProduct: true,
    pendingBrief: "",
    adCount: 1,
  });
  assert.equal(watching.status, "working");
  assert.equal(
    watching.plan.find(({ id }) => id === "results")?.state,
    "running",
  );

  const notLive = { ...live, roundResults: null } as unknown as CreativeRun;
  assert.equal(
    roundSession({
      run: notLive,
      hasProduct: true,
      pendingBrief: "",
      adCount: 1,
    }).need?.kind,
    "launch",
  );
});
