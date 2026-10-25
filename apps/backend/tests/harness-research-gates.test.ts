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
import { brandPageIds } from "../src/studio/harness/advertiser-pages";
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
  market: "FR",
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
  overrides: { market?: string; maxAdDetailLookups?: number } = {},
) {
  await assert.rejects(
    runHarnessEngine({
      runId: "gates",
      userId: "owner",
      objective: "Launch Daily Greens",
      budgetMicro: 250_000,
      context: { ...context, market: overrides.market ?? context.market },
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

test("a competitive analysis waits for web discovery and several named ad searches", async () => {
  const state = stateWithSelectedAd();
  await runScript(
    state,
    scriptedLead([
      ["submit_competitive_analysis", analysis],
      ["submit_competitive_analysis", analysis],
    ]),
  );
  assert.match(state.results["call-1"]!, /search_web/);
  assert.equal(state.competitiveAnalysis, undefined);

  const searched = stateWithSelectedAd();
  searched.webResearchCalls = 1;
  searched.adSearchQueries = ["rival greens"];
  await runScript(
    searched,
    scriptedLead([["submit_competitive_analysis", analysis]]),
  );
  assert.match(searched.results["call-1"]!, /Only 1 distinct Meta ad search/);

  searched.adSearchQueries = ["rival greens", "green boost", "super vert"];
  searched.results = { ads: searched.results.ads! };
  await runScript(
    searched,
    scriptedLead([["submit_competitive_analysis", analysis]]),
  );
  assert.equal(
    searched.competitiveAnalysis?.competitors[0]?.advertiser,
    "Rival Greens",
  );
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
    market: "GB",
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

test("native Meta search is not offered without a configured token", async () => {
  const saved = [process.env.META_ACCESS_TOKEN, process.env.META_ACCEESS_TOKEN];
  delete process.env.META_ACCESS_TOKEN;
  delete process.env.META_ACCEESS_TOKEN;
  try {
    let toolNames: string[] = [];
    await runScript(
      initialState(),
      scriptedLead([], (request) => {
        toolNames = request.tools.map(({ name }) => name);
      }),
    );
    assert.ok(toolNames.includes("search_web"));
    assert.ok(!toolNames.includes("search_competitor_ads"));
  } finally {
    if (saved[0]) process.env.META_ACCESS_TOKEN = saved[0];
    if (saved[1]) process.env.META_ACCEESS_TOKEN = saved[1];
  }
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
    /found no Meta ads from competitors selling this product type/,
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

test("advertiser ad search asks for one brand's ads in the campaign country", async () => {
  process.env.TREG_TOKEN = "test-token";
  let requested = "";
  const treg = new TregClient(async (input) => {
    const url = new URL(String(input));
    requested = `${url.pathname}?${url.searchParams}`;
    return Response.json({
      results: [
        {
          ad_archive_id: "222",
          page_name: "Rival Greens",
          collation_count: 4,
          snapshot: { body: { text: "Rival Greens poudre verte" } },
        },
      ],
    });
  });
  const state = initialState();
  await runScript(
    state,
    scriptedLead([["search_advertiser_ads", { brand: "Rival Greens" }]]),
    treg,
  );
  assert.equal(
    requested,
    "/call/scrapecreators.x.v1-facebook-adlibrary-company-ads?companyName=Rival+Greens&country=FR&status=ACTIVE&trim=true",
  );
  assert.deepEqual(state.adSearchQueries, ["rival greens"]);
  assert.match(state.results["call-1"]!, /"variantCount":4/);
});

test("web search stops being offered after its limit", async () => {
  const state = initialState();
  state.webResearchCalls = 5;
  let toolNames: string[] = [];
  await runScript(
    state,
    scriptedLead([], (request) => {
      toolNames = request.tools.map(({ name }) => name);
    }),
  );
  assert.ok(!toolNames.includes("search_web"));
  assert.ok(toolNames.includes("search_advertiser_ads"));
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
    /search_advertiser_ads/,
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
  await runScript(
    state,
    scriptedLead([
      ["search_advertiser_ads", { brand: "Rival Greens" }],
      selectRivalAd,
      ["search_advertiser_ads", { brand: " rival  greens " }],
    ]),
    treg,
  );
  assert.deepEqual(
    state.sources.map(({ url }) => url),
    [competitorAd.sourceUrl],
  );
  assert.match(state.results["call-3"]!, /already searched/);
});

test("invented URLs are dropped from the creative draft instead of voiding it", async () => {
  const state = stateWithSelectedAd();
  state.competitiveAnalysis = analysis;
  const known = state.sources.map(({ url }) => url);
  const angle = (id: string, family: string) => ({
    id,
    family,
    title: `Angle ${id}`,
    audience: "French adults who skip vegetables",
    problem: "Eating enough greens every day is hard.",
    message: "One scoop covers the daily greens gap.",
    hook: "Your greens, done before coffee.",
    visualDirection: "Bright kitchen counter, morning light.",
    rationale: "Competitors focus on routine; taste is open.",
    hypothesis: "A taste-led hook lifts click-through.",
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
    title: id,
    audience: "French adults",
    problem: "Greens are hard to eat daily.",
    message: "91 nutrients in one scoop.",
    hook: "91 nutriments, une cuillère.",
    visualDirection: "Pack and scoop on black.",
    rationale: "Women's Best leads with 80+ ingredients.",
    hypothesis: "A number-led hook lifts thumb-stop rate.",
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

test("a brand whose name lookup finds no page falls back to its own ads by keyword", async () => {
  process.env.TREG_TOKEN = "test-token";
  const paths: string[] = [];
  const treg = new TregClient(async (input) => {
    const url = new URL(String(input));
    paths.push(url.pathname);
    if (url.pathname.endsWith("company-ads"))
      return Response.json({ results: [] });
    return Response.json({
      searchResults: [
        {
          ad_archive_id: "301",
          page_name: "yfood",
          snapshot: { body: { text: "Ton repas à boire" } },
        },
        {
          ad_archive_id: "302",
          page_name: "Greyfood",
          snapshot: { body: { text: "Plats cuisinés" } },
        },
      ],
    });
  });
  const state = initialState();
  await runScript(
    state,
    scriptedLead([["search_advertiser_ads", { brand: "yfood" }]]),
    treg,
  );
  assert.deepEqual(paths, [
    "/call/scrapecreators.x.v1-facebook-adlibrary-company-ads",
    "/call/scrapecreators.x.v1-facebook-adlibrary-search-ads",
  ]);
  const result = JSON.parse(state.results["call-1"]!);
  assert.deepEqual(
    result.ads.map((ad: { advertiser: string }) => ad.advertiser),
    ["yfood"],
  );
});

test("a category search lists which advertisers are active", async () => {
  process.env.TREG_TOKEN = "test-token";
  const treg = new TregClient(async () =>
    Response.json({
      searchResults: ["yfood", "yfood", "Panda Tea"].map((page, index) => ({
        ad_archive_id: String(400 + index),
        page_name: page,
        snapshot: { body: { text: `Annonce ${index}` } },
      })),
    }),
  );
  const state = initialState();
  await runScript(
    state,
    scriptedLead([["search_category_ads", { keyword: "repas à boire" }]]),
    treg,
  );
  assert.deepEqual(JSON.parse(state.results["call-1"]!).activeAdvertisers, [
    { advertiser: "yfood", ads: 2 },
    { advertiser: "Panda Tea", ads: 1 },
  ]);
});

test("a brand search returns every ad of the pages named after the brand, without keyword noise", async () => {
  const keywordHits: AdReference[] = [
    { ...nativeAd("1", "Champagne Perrier-Jouët", "900"), text: "Perrier-Jouët Belle Epoque" },
    nativeAd("2", "Rival Greens", "500"),
    nativeAd("3", "Carrefour Vichy", "700"),
  ];
  const pageAds = [nativeAd("2", "Rival Greens", "500"), nativeAd("4", "Rival Greens", "500")];
  const requests: Array<string[] | undefined> = [];
  const state = initialState();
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
      searchAds: async (input) => {
        requests.push(input.pageIds);
        return { items: input.pageIds ? pageAds : keywordHits, cursor: null };
      },
      respond: scriptedLead([
        ["search_competitor_ads", { query: "Rival Greens", country: "FR", mediaType: "ALL" }],
      ]),
    }),
    new RegExp(STOP),
  );
  assert.deepEqual(requests, [undefined, ["500"]]);
  const result = JSON.parse(state.results["call-1"]!);
  assert.deepEqual(result.ads.map((ad: { id: string }) => ad.id), ["2", "4"]);
  assert.deepEqual(result.data.advertiserPageIds, ["500"]);
});

test("a category keyword with no page of that name keeps the keyword results", () => {
  assert.deepEqual(
    brandPageIds([nativeAd("1", "DASH Water", "1"), nativeAd("2", "Revivr", "2")], "eau pétillante"),
    [],
  );
  assert.deepEqual(
    brandPageIds(
      [nativeAd("1", "Eric Favre Sport", "7"), nativeAd("2", "Éric Favre", "8"), nativeAd("3", "Eric Favre Sport", "7")],
      "Eric Favre",
    ),
    ["7", "8"],
  );
  assert.deepEqual(brandPageIds([nativeAd("1", "Champagne Perrier-Jouët", "9")], "Perrier"), []);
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
