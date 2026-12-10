import assert from "node:assert/strict";
import test from "node:test";
import type { AgentRespond } from "../src/studio/agent-collaboration";
import { runHarnessEngine } from "../src/studio/harness/harness.engine";
import {
  initialState,
  type CompetitiveAnalysis,
  type CompetitorAd,
  type HarnessContext,
  type HarnessState,
  validateProposals,
} from "../src/studio/harness/harness.schema";
import { euReachFromAdDetails } from "../src/studio/harness/ad-reach-lookup";
import type { AdReference } from "../src/ad-references/ad-references.types";
import { AccessError } from "../src/billing/catalog";
import {
  TregClient,
  canonicalAdLibraryUrl,
  researchDescriptor,
  researchAds,
  researchSources,
} from "../src/studio/harness/treg.client";

const STOP = "test script finished";
const context: HarnessContext = {
  brandId: "brand",
  brandName: "Daily Greens Co",
  product: {
    id: "product",
    name: "Daily Greens",
    description: "Supergreens powder",
  },
  category: "Daily Greens: Supergreens powder",
  markets: ["FR"],
  brandBrain: {},
  priorResearch: null,
  leadModel: "test",
  creativeModel: "test",
};
const competitorAd: CompetitorAd = {
  id: "111",
  advertiser: "Rival Greens",
  relationship: "direct",
  text: "Rival Greens poudre de super greens au quotidien",
  sourceUrl: "https://www.facebook.com/ads/library/?id=111",
  landingUrl: null,
  format: "IMAGE",
  media: [],
  active: true,
  relevance: "Sells a greens powder to the same French audience.",
};
const analysis: CompetitiveAnalysis = {
  summary:
    "Rival Greens leads with daily-routine messaging for its greens powder, the only creative pattern observed across the selected ads in France.",
  competitors: [
    {
      advertiser: competitorAd.advertiser,
      relationship: "direct",
      positioning: "Daily greens routine for busy French adults.",
      observedAdIds: [competitorAd.id],
      sourceUrls: [competitorAd.sourceUrl],
    },
  ],
  creativePatterns: [
    {
      pattern: "Daily routine",
      observation: "The ad frames greens powder as an everyday habit.",
      adIds: [competitorAd.id],
      sourceUrls: [competitorAd.sourceUrl],
    },
  ],
  performanceSignals: [],
  opportunities: [
    {
      opportunity: "Own taste rather than routine",
      rationale: "The observed ad leaves taste unaddressed in its copy.",
      sourceUrls: [competitorAd.sourceUrl],
    },
  ],
  limitations: ["Public ad records do not report conversions."],
};

function stateWithSelectedAd(): HarnessState {
  const state = initialState();
  state.sources = [
    { url: "https://example.com/greens", title: "Greens market" },
    { url: competitorAd.sourceUrl, title: competitorAd.advertiser },
  ];
  state.results.ads = JSON.stringify({ ads: [competitorAd] });
  state.reviewedAdIds = [competitorAd.id];
  state.competitorAds = [competitorAd];
  return state;
}

// Plays the given tool calls in order, then stops the engine.
function scriptedLead(
  calls: ReadonlyArray<readonly [string, unknown]>,
  onRequest?: (request: Parameters<AgentRespond>[0]) => void,
): AgentRespond {
  let step = 0;
  return async (request) => {
    onRequest?.(request);
    const next = calls[step];
    if (!next) throw new Error(STOP);
    const [name, args] = next;
    step++;
    return {
      text: "",
      output: [
        {
          type: "function_call",
          call_id: `call-${step}`,
          name,
          arguments: JSON.stringify(args),
        },
      ],
    };
  };
}

async function runScript(
  state: HarnessState,
  respond: AgentRespond,
  treg = new TregClient(),
  overrides: {
    markets?: string[];
    maxAdDetailLookups?: number;
    competitors?: HarnessContext["competitors"];
    brandVoice?: HarnessContext["brandVoice"];
  } = {},
) {
  await assert.rejects(
    runHarnessEngine({
      runId: "gates",
      userId: "owner",
      objective: "Launch Daily Greens",
      budgetMicro: 250_000,
      context: {
        ...context,
        markets: overrides.markets ?? context.markets,
        competitors: overrides.competitors,
        brandVoice: overrides.brandVoice,
      },
      maxAdDetailLookups: overrides.maxAdDetailLookups,
      state,
      treg,
      save: async () => {},
      active: async () => {},
      meterResearch: async (_, work) => work(),
      respond,
    }),
    new RegExp(STOP),
  );
}

test("re-sending an already selected ad keeps the competitive analysis", async () => {
  const state = stateWithSelectedAd();
  state.competitiveAnalysis = analysis;
  await runScript(
    state,
    scriptedLead([
      [
        "select_competitor_ads",
        {
          ads: [
            {
              id: competitorAd.id,
              relationship: "direct",
              relevance: competitorAd.relevance,
              evidenceExcerpt: "poudre de super greens",
            },
          ],
        },
      ],
    ]),
  );
  assert.deepEqual(state.competitiveAnalysis, analysis);
  assert.match(state.results["call-1"]!, /Selection unchanged: 1 ad/);
});

test("a rejected Treg credential stops the run at once instead of stalling", async () => {
  process.env.TREG_TOKEN = "expired-token";
  const treg = new TregClient(async () =>
    Response.json({ detail: "invalid token" }, { status: 401 }),
  );
  await assert.rejects(
    runHarnessEngine({
      runId: "gates",
      userId: "owner",
      objective: "Launch Daily Greens",
      budgetMicro: 250_000,
      context,
      state: initialState(),
      treg,
      save: async () => {},
      active: async () => {},
      meterResearch: async (_, work) => work(),
      respond: scriptedLead([["search_web", { query: "poudres greens" }]]),
    }),
    /rejected Narrativee's server credential/,
  );
});

test("search_web routes through Treg and counts as competitor discovery", async () => {
  process.env.TREG_TOKEN = "test-token";
  let requested: { path: string; body: unknown } | undefined;
  const treg = new TregClient(async (input, init) => {
    const url = new URL(String(input));
    requested = { path: url.pathname, body: JSON.parse(String(init?.body)) };
    return Response.json({
      output: {
        results: [
          { url: "https://example.com/best-greens", title: "Best greens" },
        ],
      },
    });
  });
  const state = initialState();
  await runScript(
    state,
    scriptedLead([["search_web", { query: "meilleures poudres greens" }]]),
    treg,
  );
  assert.deepEqual(requested, {
    path: "/call/treg.web.search",
    body: { q: "meilleures poudres greens", limit: 8 },
  });
  assert.equal(state.webResearchCalls, 1);
  assert.ok(
    state.sources.some(({ url }) => url === "https://example.com/best-greens"),
  );
});

test("the analysis tool only accepts collected URLs and selected ad IDs", async () => {
  const state = stateWithSelectedAd();
  let parameters = "";
  await runScript(
    state,
    scriptedLead([], (request) => {
      parameters = JSON.stringify(
        request.tools.find(
          (tool) => tool.name === "submit_competitive_analysis",
        )?.parameters,
      );
    }),
  );
  assert.match(parameters, /"enum":\["https:\/\/example.com\/greens"/);
  assert.match(parameters, /"enum":\["111"\]/);
});

test("ad library permalinks are canonical and repeated card copy is dropped", () => {
  assert.equal(
    canonicalAdLibraryUrl("https://www.facebook.com/ads/library?id=42"),
    "https://www.facebook.com/ads/library/?id=42",
  );
  assert.deepEqual(
    researchSources({ url: "https://www.facebook.com/ads/library?id=42" }).map(
      ({ url }) => url,
    ),
    ["https://www.facebook.com/ads/library/?id=42"],
  );
  const [ad] = researchAds({
    ad_archive_id: "42",
    page_name: "Rival Greens",
    collation_count: 3,
    snapshot: {
      body: { text: "Same copy" },
      cards: [{ body: "Same copy" }, { body: "Same copy " }],
    },
  });
  assert.equal(ad?.text, "Same copy");
  assert.equal(ad?.variantCount, 3);
});

function stateWithObservedAd(): HarnessState {
  const state = initialState();
  state.sources = [{ url: competitorAd.sourceUrl, title: "Rival Greens" }];
  state.results.ads = JSON.stringify({ ads: [competitorAd] });
  return state;
}

const selectRivalAd = [
  "select_competitor_ads",
  {
    ads: [
      {
        id: competitorAd.id,
        relationship: "direct",
        relevance: competitorAd.relevance,
        evidenceExcerpt: "poudre de super greens",
      },
    ],
  },
] as const;

test("selected ads in EU markets get Meta's published reach from their Ad Library page", async () => {
  process.env.TREG_TOKEN = "test-token";
  const requested: string[] = [];
  const treg = new TregClient(async (input) => {
    const url = new URL(String(input));
    requested.push(`${url.pathname}?${url.searchParams}`);
    return Response.json({ eu_transparency: { eu_total_reach: 281_731 } });
  });
  const state = stateWithObservedAd();
  await runScript(state, scriptedLead([selectRivalAd]), treg, {
    maxAdDetailLookups: 12,
  });
  assert.deepEqual(requested, [
    "/call/scrapecreators.x.v1-facebook-adlibrary-ad?id=111&cache_max_age=7d",
  ]);
  assert.equal(state.competitorAds?.[0]?.euReach, 281_731);
  assert.deepEqual(state.adRanking?.ads[0]?.signal, {
    basis: "eu_reach",
    euReach: 281_731,
  });
  assert.deepEqual(state.reachLookupAdIds, [competitorAd.id]);
});

test("an ad that already has its visuals is not looked up outside the EU, and nothing is looked up when lookups are off", async () => {
  process.env.TREG_TOKEN = "test-token";
  let calls = 0;
  const treg = new TregClient(async () => {
    calls++;
    return Response.json({});
  });
  const withVisuals = () => {
    const state = initialState();
    state.sources = [{ url: competitorAd.sourceUrl, title: "Rival Greens" }];
    state.results.ads = JSON.stringify({
      ads: [{ ...competitorAd, media: ["https://scontent.example.com/a.jpg"] }],
    });
    return state;
  };
  await runScript(withVisuals(), scriptedLead([selectRivalAd]), treg, {
    markets: ["GB"],
    maxAdDetailLookups: 12,
  });
  await runScript(stateWithObservedAd(), scriptedLead([selectRivalAd]), treg);
  assert.equal(calls, 0);
});

test("an ad from Meta's API keeps its reach and gets its visuals from one detail read", async () => {
  process.env.TREG_TOKEN = "test-token";
  let calls = 0;
  const treg = new TregClient(async () => {
    calls++;
    return Response.json({
      adArchiveID: competitorAd.id,
      pageName: competitorAd.advertiser,
      snapshot: {
        cards: [
          { video_preview_image_url: "https://scontent.example.com/v.jpg" },
        ],
      },
      eu_transparency: { eu_total_reach: 1 },
    });
  });
  const state = initialState();
  state.sources = [{ url: competitorAd.sourceUrl, title: "Rival Greens" }];
  state.results.ads = JSON.stringify({
    ads: [{ ...competitorAd, euReach: 52_000 }],
  });
  await runScript(state, scriptedLead([selectRivalAd]), treg, {
    maxAdDetailLookups: 12,
  });
  assert.equal(calls, 1);
  assert.equal(state.competitorAds?.[0]?.euReach, 52_000);
  assert.deepEqual(state.competitorAds?.[0]?.media, [
    "https://scontent.example.com/v.jpg",
  ]);
});

test("EU reach is read from the DSA transparency block", () => {
  assert.equal(
    euReachFromAdDetails({ eu_transparency: { eu_total_reach: 42 } }),
    42,
  );
  assert.equal(euReachFromAdDetails({ aaa_info: { eu_total_reach: 7 } }), 7);
  assert.equal(euReachFromAdDetails({ reachEstimate: null }), null);
});

test("rejecting newly found ads counts as progress, re-rejecting them does not", async () => {
  const state = initialState();
  const otherAd = { ...competitorAd, id: "222", advertiser: "Champagne House" };
  state.results.ads = JSON.stringify({ ads: [competitorAd, otherAd] });
  const reject = (id: string) =>
    [
      "select_competitor_ads",
      {
        ads: [
          {
            id,
            relationship: "reject",
            relevance: "Promotes another product type entirely.",
            evidenceExcerpt: "not applicable",
          },
        ],
      },
    ] as const;
  const stalls: number[] = [];
  await runScript(
    state,
    scriptedLead(
      [reject(competitorAd.id), reject(otherAd.id), reject(otherAd.id)],
      () => stalls.push(state.stalledRounds ?? 0),
    ),
  );
  // Read before each turn: after the first, second and third rejection.
  assert.deepEqual(stalls.slice(1), [0, 0, 1]);
});

test("a stall with no competitor ads says the ad library had none", async () => {
  const state = initialState();
  state.round = 4;
  state.stalledRounds = 5;
  state.adResearchAttempted = true;
  await assert.rejects(
    runHarnessEngine({
      runId: "gates",
      userId: "owner",
      objective: "Launch Daily Greens",
      budgetMicro: 250_000,
      context,
      state,
      treg: new TregClient(),
      save: async () => {},
      active: async () => {},
      meterResearch: async (_, work) => work(),
      respond: scriptedLead([["search_web", { query: "poudres greens" }]]),
    }),
    /None of your saved competitors' ads in this market sells this product type/,
  );
});

test("a reject verdict removes a selected ad without needing evidence", async () => {
  const state = stateWithSelectedAd();
  state.competitiveAnalysis = analysis;
  await runScript(
    state,
    scriptedLead([
      [
        "select_competitor_ads",
        {
          ads: [
            {
              id: competitorAd.id,
              relationship: "reject",
              relevance: "Promotes a protein bar, not a greens powder.",
              evidenceExcerpt: "not applicable",
            },
          ],
        },
      ],
    ]),
  );
  assert.deepEqual(state.competitorAds, []);
  assert.equal(state.competitiveAnalysis, undefined);
});

test("one bad ad verdict is skipped instead of failing the whole selection", async () => {
  const state = initialState();
  const otherAd = { ...competitorAd, id: "222", text: "Autre marque, shaker" };
  state.results.ads = JSON.stringify({ ads: [competitorAd, otherAd] });
  const requests: Parameters<AgentRespond>[0][] = [];
  await runScript(
    state,
    scriptedLead(
      [
        [
          "select_competitor_ads",
          {
            ads: [
              {
                id: competitorAd.id,
                relationship: "direct",
                relevance: "Sells a greens powder in France.",
                evidenceExcerpt: "poudre de super greens",
              },
              {
                id: otherAd.id,
                relationship: "direct",
                relevance: "Claims a greens powder with an invented excerpt.",
                evidenceExcerpt: "not in the ad",
              },
            ],
          },
        ],
      ],
      (request) => requests.push(request),
    ),
  );
  assert.deepEqual(
    state.competitorAds?.map((ad) => ad.id),
    [competitorAd.id],
  );
  const result = JSON.parse(state.results["call-1"]!);
  assert.equal(result.error, undefined);
  assert.equal(result.skipped[0].id, otherAd.id);
  // The forced selection handoff ends once a selection call succeeds.
  assert.ok(requests[1]!.tools.length > 1);
});

test("web search stops being offered after its limit", async () => {
  const state = initialState();
  state.webResearchCalls = 3;
  let toolNames: string[] = [];
  await runScript(
    state,
    scriptedLead([], (request) => {
      toolNames = request.tools.map(({ name }) => name);
    }),
  );
  assert.ok(!toolNames.includes("search_web"));
  assert.ok(toolNames.includes("submit_competitive_analysis"));
});

test("Meta's official API through Treg is refused until Narrativee connects its own credential", () => {
  assert.throws(
    () =>
      researchDescriptor({
        id: "meta-ad-library.meta-ads.library.search",
        method: "GET",
        capability: "meta-ads.library.search",
        kind: "data",
        input: {},
        cost: {},
      }),
    /not connected/,
  );
});

test("a failed reach lookup is reported instead of looking like missing reach", async () => {
  process.env.TREG_TOKEN = "test-token";
  const treg = new TregClient(async () =>
    Response.json(
      { message: "Invalid 'cache_max_age' query parameter" },
      { status: 400 },
    ),
  );
  const state = stateWithObservedAd();
  await runScript(state, scriptedLead([selectRivalAd]), treg, {
    maxAdDetailLookups: 12,
  });
  assert.equal(state.competitorAds?.[0]?.euReach, undefined);
  assert.ok(
    state.events.some(({ message }) =>
      /0 of 1 selected ads \(1 lookup\(s\) failed: .*HTTP 400.*cache_max_age/.test(
        message,
      ),
    ),
  );
});

test("an oversized model input is condensed and the turn retried once", async () => {
  const state = stateWithSelectedAd();
  state.researchCalls = 1;
  state.input = [{ role: "user", content: "Launch Daily Greens" }];
  let calls = 0;
  await runScript(state, async () => {
    calls++;
    if (calls === 1)
      throw new AccessError(
        "INPUT_TOO_LARGE",
        "The request is too large.",
        413,
      );
    throw new Error(STOP);
  });
  assert.equal(calls, 2);
  assert.ok(
    state.events.some(({ message }) => /fit the model's context/.test(message)),
  );

  const stillTooLarge = stateWithSelectedAd();
  await assert.rejects(
    runHarnessEngine({
      runId: "too-large",
      userId: "owner",
      objective: "Launch Daily Greens",
      budgetMicro: 250_000,
      context,
      state: stillTooLarge,
      treg: new TregClient(),
      save: async () => {},
      active: async () => {},
      meterResearch: async (_, work) => work(),
      respond: async () => {
        throw new AccessError(
          "INPUT_TOO_LARGE",
          "The request is too large.",
          413,
        );
      },
    }),
    /too large/,
  );
});

test("only selected ads become citable sources", async () => {
  process.env.TREG_TOKEN = "test-token";
  const treg = new TregClient(async () =>
    Response.json({
      results: [
        {
          ad_archive_id: competitorAd.id,
          page_name: competitorAd.advertiser,
          snapshot: { body: { text: competitorAd.text } },
        },
        {
          ad_archive_id: "999",
          page_name: "Unrelated Shop",
          snapshot: { body: { text: "Unrelated product" } },
        },
      ],
    }),
  );
  const state = initialState();
  await runScript(state, scriptedLead([selectRivalAd]), treg, {
    competitors: [
      { name: "Rival Greens", type: "direct", domain: null, metaPageId: "42" },
    ],
  });
  assert.deepEqual(
    state.sources.map(({ url }) => url),
    [competitorAd.sourceUrl],
  );
});

test("invented URLs are dropped from the creative draft instead of voiding it", async () => {
  const state = stateWithSelectedAd();
  state.competitiveAnalysis = analysis;
  const known = state.sources.map(({ url }) => url);
  const angle = (id: string, family: string) => ({
    id,
    family,
    format: "stat_callout",
    missingBelief: "disbelief",
    title: `Angle ${id}`,
    audience: "French adults who skip vegetables",
    problem: "Eating enough greens every day is hard.",
    message: "One scoop covers the daily greens gap.",
    hook: "Your greens, done before coffee.",
    visualDirection: "Bright kitchen counter, morning light.",
    rationale: "Competitors focus on routine; taste is open.",
    hypothesis: "A taste-led hook lifts click-through.",
    signals: [],
    hookOptions: [
      {
        text: "Your greens, done before coffee.",
        score: 5,
        reason: "Specific and in the buyers' words.",
      },
      {
        text: "Discover our product",
        score: 2,
        reason: "Only announces the product.",
      },
    ],
    sourceUrls: [known[1]!, "https://invented.example/page"],
  });
  let step = 0;
  await runScript(state, async (request) => {
    if (request.agent === "creator")
      return {
        output: [],
        text: JSON.stringify({
          summary: "Three directions",
          angles: [
            angle("a", "routine_identity"),
            angle("b", "comparison"),
            angle("c", "seasonal_moment"),
          ],
        }),
      };
    if (step++) throw new Error(STOP);
    return {
      text: "",
      output: [
        {
          type: "function_call",
          call_id: "consult",
          name: "consult_creative",
          arguments: JSON.stringify({
            brief: "Develop angles against the Rival Greens routine message",
          }),
        },
      ],
    };
  });
  assert.equal(state.creativeConsulted, true);
  assert.deepEqual(state.creativeDraft?.angles[0]?.sourceUrls, [known[1]]);
});

test("carousel and dynamic ads keep the visuals stored on their cards", () => {
  const [ad] = researchAds({
    ad_archive_id: "77",
    page_name: "AG1 by Athletic Greens",
    snapshot: {
      body: { text: "One scoop of AG1 each morning" },
      images: [],
      cards: [
        {
          body: "One scoop of AG1 each morning",
          video_preview_image_url: "https://scontent.example.com/preview.jpg",
        },
      ],
    },
  });
  assert.deepEqual(ad?.media, ["https://scontent.example.com/preview.jpg"]);
});

test("a proposal set may not repeat an angle family", () => {
  const angle = (id: string) => ({
    id,
    family: "product_proof",
    format: "stat_callout",
    missingBelief: "disbelief",
    title: id,
    audience: "French adults",
    problem: "Greens are hard to eat daily.",
    message: "91 nutrients in one scoop.",
    hook: "91 nutriments, une cuillère.",
    visualDirection: "Pack and scoop on black.",
    rationale: "Women's Best leads with 80+ ingredients.",
    hypothesis: "A number-led hook lifts thumb-stop rate.",
    signals: [],
    hookOptions: [
      {
        text: "91 nutriments, une cuillère.",
        score: 5,
        reason: "Specific and in the buyers' words.",
      },
      {
        text: "Discover our product",
        score: 2,
        reason: "Only announces the product.",
      },
    ],
    sourceUrls: [competitorAd.sourceUrl],
  });
  assert.throws(
    () =>
      validateProposals(
        { summary: "Three angles", angles: ["a", "b", "c"].map(angle) },
        [{ url: competitorAd.sourceUrl, title: "Rival Greens" }],
      ),
    /different family/,
  );
});

function nativeAd(id: string, advertiser: string, pageId: string): AdReference {
  return {
    id,
    advertiser,
    pageId,
    text: `${advertiser} poudre de super greens au quotidien`,
    imageUrl: null,
    videoUrl: null,
    sourceUrl: `https://www.facebook.com/ads/library/?id=${id}`,
    active: true,
  };
}

test("a selected ad revealed as a video by its details is removed", async () => {
  process.env.TREG_TOKEN = "test-token";
  const treg = new TregClient(async () =>
    Response.json({
      adArchiveID: competitorAd.id,
      pageName: competitorAd.advertiser,
      snapshot: {
        display_format: "VIDEO",
        videos: [{ video_hd_url: "https://video.example.com/a.mp4" }],
      },
    }),
  );
  const state = stateWithObservedAd();
  await runScript(state, scriptedLead([selectRivalAd]), treg, {
    maxAdDetailLookups: 12,
  });
  assert.deepEqual(state.competitorAds, []);
  assert.ok(
    state.events.some(({ message }) => /Removed 1 video ad/.test(message)),
  );
});

test("a dynamic ad made of video clips is removed like a video", async () => {
  process.env.TREG_TOKEN = "test-token";
  const treg = new TregClient(async () =>
    Response.json({
      adArchiveID: competitorAd.id,
      pageName: competitorAd.advertiser,
      snapshot: {
        display_format: "DCO",
        cards: [
          {
            video_preview_image_url: "https://scontent.example.com/still.jpg",
            video_hd_url: "https://video.example.com/clip.mp4",
          },
        ],
      },
    }),
  );
  const state = stateWithObservedAd();
  state.results.ads = JSON.stringify({
    ads: [{ ...competitorAd, format: null }],
  });
  await runScript(state, scriptedLead([selectRivalAd]), treg, {
    maxAdDetailLookups: 12,
  });
  assert.deepEqual(state.competitorAds, []);
});

test("selecting ads saves competitor analytics, and resuming adds the analysis themes", async () => {
  const state = stateWithObservedAd();
  await runScript(state, scriptedLead([selectRivalAd]));
  assert.equal(state.adAnalytics?.adCount, 1);
  assert.deepEqual(
    state.adAnalytics?.formats.map(({ label }) => label),
    ["image"],
  );
  assert.match(state.results["call-1"]!, /"adAnalytics"/);

  state.competitiveAnalysis = analysis;
  await runScript(state, scriptedLead([]));
  assert.deepEqual(
    state.adAnalytics?.themes.map(({ label, adIds }) => [label, adIds]),
    [["Daily routine", [competitorAd.id]]],
  );
});

test("with customer data, the specialist is briefed only after the audience insights", async () => {
  const brandVoice = {
    mentions: 2,
    sentiment: { positive: 1, negative: 1, neutral: 0, mixed: 0 },
    themes: [
      {
        kind: "complaint",
        topic: "Taste",
        count: 2,
        quotes: [
          {
            text: "Tastes like grass, I gave up after a week",
            url: "https://ig/p/1",
            source: "instagram",
          },
        ],
      },
    ],
  } as unknown as HarnessContext["brandVoice"];
  const insights = {
    insights: [
      {
        kind: "objection",
        insight: "Buyers drop greens powders because they taste like grass.",
        evidence: [
          {
            kind: "customer",
            label: "Taste",
            detail: "Tastes like grass, I gave up after a week",
            url: null,
          },
        ],
      },
      {
        kind: "desire",
        insight:
          "Buyers want a greens habit they can keep past the first week.",
        evidence: [
          {
            kind: "customer",
            label: "Taste",
            detail: "I gave up after a week",
            url: null,
          },
        ],
      },
    ],
  };
  const consult = [
    "consult_creative",
    { brief: "Develop angles that answer the taste objection" },
  ] as const;
  const state = stateWithSelectedAd();
  state.competitiveAnalysis = analysis;
  const lead = scriptedLead([
    consult,
    ["submit_audience_insights", insights],
    consult,
  ]);
  let briefed = false;
  await runScript(
    state,
    async (request) => {
      if (request.agent !== "creator") return lead(request);
      briefed = true;
      throw new Error(STOP);
    },
    new TregClient(),
    { brandVoice },
  );
  assert.equal(briefed, true);
  assert.equal(state.audienceInsights?.length, 2);
  assert.equal(
    state.audienceInsights?.[1]?.evidence[0]?.detail,
    "Tastes like grass, I gave up after a week",
  );
  assert.match(
    JSON.stringify(state.input),
    /Submit the audience insights from context.audience/,
  );
});
